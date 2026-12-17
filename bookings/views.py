from datetime import datetime

from django.conf import settings
from django.contrib import messages
from django.core.mail import send_mail
from django.db import IntegrityError, transaction
from django.db.models import Q
from django.http import JsonResponse
from django.shortcuts import get_object_or_404, redirect, render
from django.views.decorators.http import require_POST

from .forms import BookingForm, ContactForm, HistoryLookupForm, free_slots
from .models import Appointment, Service


def home(request):
    """Home page: hero with falling products + three featured services."""
    featured = Service.objects.filter(is_available=True)[:3]
    return render(request, "home.html", {"services": featured})


def about(request):
    return render(request, "about.html")


def gallery(request):
    return render(request, "gallery.html")


def services(request):
    """Service listing with search (?q=) from the database."""
    q = request.GET.get("q", "").strip()
    items = Service.objects.filter(is_available=True)
    if q:
        items = items.filter(Q(service_name__icontains=q) | Q(description__icontains=q))
    return render(request, "services.html", {"services": items, "q": q})


def send_confirmation_email(appt):
    """Confirmation email (printed in the terminal while EMAIL_BACKEND is 'console')."""
    body = (
        f"Hi {appt.customer_name},\n\n"
        f"Your appointment at Glow Beauty Studio is booked!\n\n"
        f"Reference : {appt.booking_reference}\n"
        f"Service   : {appt.service.service_name}\n"
        f"Date      : {appt.booking_date:%A, %d %B %Y}\n"
        f"Time      : {appt.booking_time:%I:%M %p}\n\n"
        f"Need to cancel? Visit My Bookings on our website.\n\n"
        f"With love,\nGlow Beauty Studio - Your Beauty, Our Passion."
    )
    send_mail(
        f"Booking confirmed - {appt.booking_reference}",
        body,
        settings.DEFAULT_FROM_EMAIL,
        [appt.email],
        fail_silently=True,  # never break a booking because email failed
    )


def book(request):
    """The main booking page. GET shows the form; POST validates and saves."""
    initial = {}
    preselected = request.GET.get("service")
    if preselected and preselected.isdigit():
        initial["service"] = preselected  # filled in from the "Book Now" button

    if request.method == "POST":
        form = BookingForm(request.POST)
        if form.is_valid():
            try:
                with transaction.atomic():
                    appt = form.save()
            except IntegrityError:
                # Two people clicked at the same instant: database constraint caught it
                form.add_error(None, "Sorry, that slot was just taken. Please choose another time.")
            else:
                send_confirmation_email(appt)
                messages.success(request, "Congratulations! Your appointment has been booked successfully.")
                return redirect("booking_success", reference=appt.booking_reference)
        else:
            messages.error(request, "Please fix the highlighted errors and try again.")
    else:
        form = BookingForm(initial=initial)

    all_services = Service.objects.filter(is_available=True)
    return render(request, "booking.html", {"form": form, "services": all_services})


def booking_success(request, reference):
    appt = get_object_or_404(Appointment, booking_reference=reference)
    return render(request, "booking_success.html", {"appt": appt})


def available_slots(request):
    """JSON API used by the booking page: /api/slots/?service=1&date=2026-12-20"""
    try:
        service = Service.objects.get(pk=int(request.GET.get("service", 0)), is_available=True)
        day = datetime.strptime(request.GET.get("date", ""), "%Y-%m-%d").date()
    except (ValueError, Service.DoesNotExist):
        return JsonResponse({"slots": []})
    slots = [
        {"value": s.strftime("%H:%M"), "label": s.strftime("%I:%M %p")}
        for s in free_slots(service, day)
    ]
    return JsonResponse({"slots": slots, "price": f"{int(service.price):,}"})


def history(request):
    """Booking history looked up by mobile number, with cancellation."""
    bookings, searched = None, None
    form = HistoryLookupForm(request.GET or None)
    if request.GET and form.is_valid():
        searched = form.cleaned_data["mobile_number"]
        bookings = Appointment.objects.filter(mobile_number=searched).select_related("service")
    return render(request, "history.html", {"form": form, "bookings": bookings, "searched": searched})


@require_POST
def cancel_booking(request, reference):
    """Cancel needs both the reference and the mobile number used for booking."""
    appt = get_object_or_404(Appointment, booking_reference=reference)
    mobile = request.POST.get("mobile_number", "")
    if mobile != appt.mobile_number:
        messages.error(request, "We could not verify this booking.")
    elif appt.booking_status in ("Completed", "Cancelled"):
        messages.error(request, f"This booking is already {appt.booking_status.lower()}.")
    else:
        appt.booking_status = "Cancelled"
        appt.save(update_fields=["booking_status"])
        messages.success(request, f"Booking {appt.booking_reference} has been cancelled. The slot is free again.")
    return redirect(f"/my-bookings/?mobile_number={mobile}")


def contact(request):
    if request.method == "POST":
        form = ContactForm(request.POST)
        if form.is_valid():
            form.save()
            messages.success(request, "Thank you! Your message has been sent. We will reply soon.")
            return redirect("contact")
        messages.error(request, "Please check the form and try again.")
    else:
        form = ContactForm()
    return render(request, "contact.html", {"contact_form": form})
