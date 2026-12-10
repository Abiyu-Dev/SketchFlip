from django.urls import path
from api.views import generate
urlpatterns = [path("api/generate/", generate)]
