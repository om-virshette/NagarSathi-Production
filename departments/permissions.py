
from rest_framework.permissions import BasePermission


class IsAdministrator(BasePermission):
    message = "Only administrators can perform this action."

    def has_permission(self, request, view):
        return (
            request.user
            and request.user.is_authenticated
            and request.user.is_active
            and request.user.role == "ADMIN"
        )

class CanManageWorkers(BasePermission):
    message = "Only administrators and department staff can create workers."

    def has_permission(self, request, view):
        user = request.user

        if not user or not user.is_authenticated or not user.is_active:
            return False

        if request.method in ("GET", "HEAD", "OPTIONS"):
            return True

        return user.role in ("ADMIN", "STAFF")