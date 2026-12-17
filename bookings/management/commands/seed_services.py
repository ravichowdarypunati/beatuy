"""Run once:  python manage.py seed_services
Adds the six starter services (with images from media/services/) if they don't exist yet.
Replace the images later from the Admin panel, or overwrite the files in media/services/."""
from django.core.management.base import BaseCommand

from bookings.models import Service

SERVICES = [
    ("Hair Styling", "Professional haircuts, styling, and hair treatments.", 500, "hair-styling.jpg"),
    ("Facial Treatment", "Skin cleansing, glowing facials, and skincare treatments.", 800, "facial.jpg"),
    ("Bridal Makeup", "Professional makeup services for weddings and special occasions.", 5000, "bridal-makeup.jpg"),
    ("Manicure", "Nail cleaning, shaping, and hand care.", 400, "manicure.jpg"),
    ("Pedicure", "Relaxing foot care and beauty treatments.", 500, "pedicure.jpg"),
    ("Hair Spa", "Deep conditioning and nourishing hair treatments.", 1000, "hair-spa.jpg"),
]


class Command(BaseCommand):
    help = "Create the starter beauty services"

    def handle(self, *args, **options):
        for name, desc, price, img in SERVICES:
            obj, created = Service.objects.get_or_create(
                service_name=name,
                defaults={"description": desc, "price": price, "image": f"services/{img}"},
            )
            self.stdout.write(("Created: " if created else "Exists:  ") + name)
        self.stdout.write(self.style.SUCCESS("Services ready."))
