from django.contrib import admin
from django.utils.html import format_html

from .models import Appointment, ContactMessage, Service


@admin.register(Service)
class ServiceAdmin(admin.ModelAdmin):
    list_display = ("thumb", "service_name", "price", "is_available")
    list_editable = ("price", "is_available")  # quick price updates from the list
    list_display_links = ("service_name",)
    search_fields = ("service_name", "description")
    list_filter = ("is_available",)

    @admin.display(description="Image")
    def thumb(self, obj):
        if obj.image:
            return format_html('<img src="{}" style="height:44px;width:44px;object-fit:cover;border-radius:10px">', obj.image.url)
        return "-"


@admin.register(Appointment)
class AppointmentAdmin(admin.ModelAdmin):
    list_display = (
        "booking_reference", "customer_name", "mobile_number", "email",
        "service", "booking_date", "booking_time", "booking_status",
    )
    list_editable = ("booking_status",)  # change status straight from the list
    list_filter = ("booking_date", "service", "booking_status")
    search_fields = ("customer_name", "mobile_number", "booking_reference", "email")
    date_hierarchy = "booking_date"
    readonly_fields = ("booking_reference", "created_at")
    actions = ["mark_confirmed", "mark_completed", "mark_cancelled"]

    @admin.action(description="Mark selected as Confirmed")
    def mark_confirmed(self, request, queryset):
        queryset.update(booking_status="Confirmed")

    @admin.action(description="Mark selected as Completed")
    def mark_completed(self, request, queryset):
        queryset.update(booking_status="Completed")

    @admin.action(description="Mark selected as Cancelled")
    def mark_cancelled(self, request, queryset):
        queryset.update(booking_status="Cancelled")


@admin.register(ContactMessage)
class ContactMessageAdmin(admin.ModelAdmin):
    list_display = ("name", "email", "created_at")
    search_fields = ("name", "email", "message")
    readonly_fields = ("created_at",)
