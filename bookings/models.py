import secrets
from datetime import time

from django.db import models
from django.db.models import Q

# Hourly slots offered by the salon (10 AM - 7 PM). Edit to change opening hours.
TIME_SLOTS = [time(h, 0) for h in range(10, 20)]


class Service(models.Model):
    """A beauty service shown on the website (managed in Django Admin)."""

    service_name = models.CharField(max_length=100, unique=True)
    description = models.TextField()
    price = models.DecimalField(max_digits=8, decimal_places=2, help_text="Starting price in rupees")
    image = models.ImageField(upload_to="services/", blank=True, null=True)
    is_available = models.BooleanField(default=True)

    class Meta:
        ordering = ["id"]

    def __str__(self):
        return self.service_name

    @property
    def price_display(self):
        # 5000.00 -> "5,000"
        return f"{int(self.price):,}"


class Appointment(models.Model):
    """A customer's booking. Every booking is stored permanently in the database."""

    STATUS_CHOICES = [
        ("Pending", "Pending"),
        ("Confirmed", "Confirmed"),
        ("Completed", "Completed"),
        ("Cancelled", "Cancelled"),
    ]

    customer_name = models.CharField(max_length=100)
    mobile_number = models.CharField(max_length=10)
    email = models.EmailField()
    service = models.ForeignKey(Service, on_delete=models.PROTECT, related_name="appointments")
    booking_date = models.DateField()
    booking_time = models.TimeField()
    booking_reference = models.CharField(max_length=20, unique=True, editable=False, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    booking_status = models.CharField(max_length=10, choices=STATUS_CHOICES, default="Pending")

    class Meta:
        ordering = ["-booking_date", "-booking_time"]
        constraints = [
            # Database-level guard: one ACTIVE booking per service/date/time.
            # Cancelled bookings free the slot again.
            models.UniqueConstraint(
                fields=["service", "booking_date", "booking_time"],
                condition=~Q(booking_status="Cancelled"),
                name="unique_active_slot_per_service",
            )
        ]

    def __str__(self):
        return f"{self.booking_reference} - {self.customer_name}"

    def save(self, *args, **kwargs):
        # Generate a friendly unique reference like GBS-7K3Q9A
        if not self.booking_reference:
            while True:
                ref = "GBS-" + secrets.token_hex(3).upper()
                if not Appointment.objects.filter(booking_reference=ref).exists():
                    self.booking_reference = ref
                    break
        super().save(*args, **kwargs)


class ContactMessage(models.Model):
    """Messages sent from the Contact form."""

    name = models.CharField(max_length=100)
    email = models.EmailField()
    message = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.name} ({self.created_at:%d %b %Y})"
