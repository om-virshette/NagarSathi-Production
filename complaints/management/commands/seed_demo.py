import os
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.utils import timezone

from complaints.models import AssignmentHistory, Complaint
from departments.models import Department, DepartmentStaffProfile, WorkerProfile

User = get_user_model()


class Command(BaseCommand):
    help = "Seed idempotent portfolio demo data across all 4 NagarSathi roles."

    def handle(self, *args, **options):
        citizen_pw = os.getenv("DEMO_CITIZEN_PASSWORD", "DemoCitizen@123")
        staff_pw = os.getenv("DEMO_STAFF_PASSWORD", "DemoStaff@123")
        worker_pw = os.getenv("DEMO_WORKER_PASSWORD", "DemoWorker@123")
        admin_pw = os.getenv("DEMO_ADMIN_PASSWORD", "DemoAdmin@123")

        dept_roads, _ = Department.objects.get_or_create(
            name="Roads & Infrastructure",
            defaults={"description": "Potholes, footpaths, and road repairs."},
        )
        dept_sanitation, _ = Department.objects.get_or_create(
            name="Solid Waste & Drainage",
            defaults={"description": "Garbage collection and stormwater drainage."},
        )

        citizen, c_created = User.objects.get_or_create(
            username="demo_citizen",
            defaults={
                "email": "citizen@nagarsathi.demo",
                "first_name": "Aarav",
                "last_name": "Patil",
                "phone": "9876543210",
                "role": User.Role.CITIZEN,
            },
        )
        if c_created:
            citizen.set_password(citizen_pw)
            citizen.save()

        staff_user, s_created = User.objects.get_or_create(
            username="demo_staff",
            defaults={
                "email": "staff@nagarsathi.demo",
                "first_name": "Priya",
                "last_name": "Kulkarni",
                "phone": "9876543211",
                "role": User.Role.STAFF,
                "is_staff": True,
            },
        )
        if s_created:
            staff_user.set_password(staff_pw)
            staff_user.save()

        DepartmentStaffProfile.objects.get_or_create(
            user=staff_user,
            defaults={
                "department": dept_roads,
                "employee_id": "STAFF-DEMO-01",
            },
        )

        worker_user, w_created = User.objects.get_or_create(
            username="demo_worker",
            defaults={
                "email": "worker@nagarsathi.demo",
                "first_name": "Vikram",
                "last_name": "Jadhav",
                "phone": "9876543212",
                "role": User.Role.WORKER,
            },
        )
        if w_created:
            worker_user.set_password(worker_pw)
            worker_user.save()

        worker_profile, _ = WorkerProfile.objects.get_or_create(
            user=worker_user,
            defaults={
                "department": dept_roads,
                "employee_id": "WRK-DEMO-01",
                "is_available": True,
            },
        )

        admin_user, a_created = User.objects.get_or_create(
            username="demo_admin",
            defaults={
                "email": "admin@nagarsathi.demo",
                "first_name": "NagarSathi",
                "last_name": "Admin",
                "phone": "9876543213",
                "role": User.Role.ADMIN,
                "is_staff": True,
                "is_superuser": True,
            },
        )
        if a_created:
            admin_user.set_password(admin_pw)
            admin_user.save()

        samples = [
            {
                "title": "Deep Pothole Near Main Bus Stop",
                "description": "Large pothole on the main carriageway causing traffic congestion.",
                "category": Complaint.Category.ROAD,
                "area": "Pimpri Main Road, Pune",
                "latitude": Decimal("18.6298000"),
                "longitude": Decimal("73.7997000"),
                "department": dept_roads,
                "assigned_worker": worker_profile,
                "status": Complaint.Status.IN_PROGRESS,
            },
            {
                "title": "Overflowing Community Garbage Bin",
                "description": "Waste bin near the market junction has not been cleared.",
                "category": Complaint.Category.GARBAGE,
                "area": "Akurdi Sector 26, Pune",
                "latitude": Decimal("18.6492000"),
                "longitude": Decimal("73.7707000"),
                "department": dept_sanitation,
                "assigned_worker": None,
                "status": Complaint.Status.PENDING,
            },
            {
                "title": "Street Light Pole Outage",
                "description": "Pedestrian crossing street light remains off after sunset.",
                "category": Complaint.Category.STREETLIGHT,
                "area": "Nigdi Pradhikaran, Pune",
                "latitude": Decimal("18.6517000"),
                "longitude": Decimal("73.7689000"),
                "department": dept_roads,
                "assigned_worker": worker_profile,
                "status": Complaint.Status.RESOLVED,
                "resolved_at": timezone.now(),
            },
        ]

        created_count = 0
        for item in samples:
            complaint, created = Complaint.objects.get_or_create(
                citizen=citizen,
                title=item["title"],
                defaults=item,
            )
            if created:
                created_count += 1
                if item.get("assigned_worker"):
                    AssignmentHistory.objects.create(
                        complaint=complaint,
                        worker=item["assigned_worker"],
                        department=item["department"],
                        assigned_by=admin_user,
                        remarks="Initial demo assignment",
                    )

        self.stdout.write(
            self.style.SUCCESS(
                f"Seed complete. New complaints created: {created_count}."
            )
        )
