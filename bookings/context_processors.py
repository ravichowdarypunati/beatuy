from django.conf import settings


def studio_info(request):
    """Makes salon details available as {{ studio.name }} etc. in every template."""
    return {"studio": settings.STUDIO_INFO}
