
import api from "./axios";

export const loginUser = async (username, password) => {
  const response = await api.post("accounts/login/", {
    username,
    password,
  });

  const { access, refresh } = response.data;

  if (!access || !refresh) {
    throw new Error("Django did not return both JWT tokens.");
  }

  localStorage.setItem("access_token", access);
  localStorage.setItem("refresh_token", refresh);

  return response.data;
};

export const getCurrentUser = async () => {
  const response = await api.get("accounts/me/");
  return response.data;
};

export const logoutUser = () => {
  localStorage.removeItem("access_token");
  localStorage.removeItem("refresh_token");
  localStorage.removeItem("user");
};
