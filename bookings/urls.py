from django.urls import path

from . import views

urlpatterns = [
    path("", views.home, name="home"),
    path("about/", views.about, name="about"),
    path("gallery/", views.gallery, name="gallery"),
    path("services/", views.services, name="services"),
    path("book/", views.book, name="book"),
    path("booking/success/<str:reference>/", views.booking_success, name="booking_success"),
    path("api/slots/", views.available_slots, name="available_slots"),
    path("my-bookings/", views.history, name="history"),
    path("my-bookings/cancel/<str:reference>/", views.cancel_booking, name="cancel_booking"),
    path("contact/", views.contact, name="contact"),
]
