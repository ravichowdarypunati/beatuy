import re
from datetime import date, datetime

from django import forms
from django.utils import timezone

from .models import TIME_SLOTS, Appointment, ContactMessage, Service

INDIAN_MOBILE = re.compile(r"^[6-9]\d{9}$")


def free_slots(service, day):
    """Return the list of time objects still free for a service on a date."""
    taken = set(
        Appointment.objects.filter(service=service, booking_date=day)
        .exclude(booking_status="Cancelled")
        .values_list("booking_time", flat=True)
    )
    now = timezone.localtime()
    slots = []
    for slot in TIME_SLOTS:
        if slot in taken:
            continue
        # hide slots that have already passed today
        if day == now.date() and slot <= now.time():
            continue
        slots.append(slot)
    return slots


class BookingForm(forms.ModelForm):
    # Time is chosen from the slot buttons; choices are validated in clean()
    booking_time = forms.ChoiceField(
        choices=[(t.strftime("%H:%M"), t.strftime("%I:%M %p")) for t in TIME_SLOTS]
    )
    service = forms.ModelChoiceField(
        queryset=Service.objects.filter(is_available=True),
        empty_label="Select a beauty service",
    )

    class Meta:
        model = Appointment
        fields = ["customer_name", "mobile_number", "email", "service", "booking_date", "booking_time"]
        widgets = {
            "customer_name": forms.TextInput(attrs={"placeholder": "Your full name"}),
            "mobile_number": forms.TextInput(
                attrs={"placeholder": "10-digit mobile number", "inputmode": "numeric", "maxlength": "14"}
            ),
            "email": forms.EmailInput(attrs={"placeholder": "you@example.com"}),
            "booking_date": forms.DateInput(attrs={"type": "date"}),
        }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields["booking_date"].widget.attrs["min"] = date.today().isoformat()
        for name, field in self.fields.items():
            field.widget.attrs.setdefault("class", "form-control glow-input")
        self.fields["service"].widget.attrs["class"] = "form-select glow-input"

    def clean_customer_name(self):
        name = self.cleaned_data["customer_name"].strip()
        if len(name) < 2 or not re.match(r"^[A-Za-z .'-]+$", name):
            raise forms.ValidationError("Please enter a valid name (letters only).")
        return name

    def clean_mobile_number(self):
        raw = re.sub(r"[\s-]", "", self.cleaned_data["mobile_number"])
        # accept +91 / 91 / 0 prefixes, store plain 10 digits
        raw = re.sub(r"^(\+91|91|0)(?=\d{10}$)", "", raw)
        if not INDIAN_MOBILE.match(raw):
            raise forms.ValidationError("Enter a valid Indian mobile number (10 digits, starting with 6-9).")
        return raw

    def clean_booking_date(self):
        day = self.cleaned_data["booking_date"]
        if day < date.today():
            raise forms.ValidationError("You cannot book a date in the past.")
        return day

    def clean(self):
        cleaned = super().clean()
        service, day, time_str = cleaned.get("service"), cleaned.get("booking_date"), cleaned.get("booking_time")
        if service and day and time_str:
            slot = datetime.strptime(time_str, "%H:%M").time()
            cleaned["booking_time"] = slot
            # Slot must be free (duplicate prevention)
            if Appointment.objects.filter(
                service=service, booking_date=day, booking_time=slot
            ).exclude(booking_status="Cancelled").exists():
                raise forms.ValidationError(
                    "Sorry, that time slot has just been taken for this service. Please choose another."
                )
            if day == date.today() and slot <= timezone.localtime().time():
                raise forms.ValidationError("That time has already passed today. Please pick a later slot.")
        return cleaned


class ContactForm(forms.ModelForm):
    class Meta:
        model = ContactMessage
        fields = ["name", "email", "message"]
        widgets = {
            "name": forms.TextInput(attrs={"placeholder": "Your name", "class": "form-control glow-input"}),
            "email": forms.EmailInput(attrs={"placeholder": "Your email", "class": "form-control glow-input"}),
            "message": forms.Textarea(attrs={"rows": 4, "placeholder": "How can we help?", "class": "form-control glow-input"}),
        }


class HistoryLookupForm(forms.Form):
    mobile_number = forms.CharField(
        max_length=14,
        widget=forms.TextInput(attrs={"placeholder": "Enter your mobile number", "class": "form-control glow-input", "inputmode": "numeric"}),
    )

    def clean_mobile_number(self):
        raw = re.sub(r"[\s-]", "", self.cleaned_data["mobile_number"])
        raw = re.sub(r"^(\+91|91|0)(?=\d{10}$)", "", raw)
        if not INDIAN_MOBILE.match(raw):
            raise forms.ValidationError("Enter a valid Indian mobile number.")
        return raw
