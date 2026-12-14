from django.contrib import admin
from .models import Department, WorkerProfile, DepartmentStaffProfile

admin.site.register(Department)
admin.site.register(WorkerProfile)
admin.site.register(DepartmentStaffProfile)