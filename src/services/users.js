import { APIClient } from "../helpers/api_helper";

const api = new APIClient();

export async function getAllUsers(params = {}) {
  const {
    page = 1,
    limit = 20,
    sortBy = "createdAt",
    sortOrder = "desc",
    search = "",
  } = params;

  try {
    const res = await api.get("/manageuser", {
      params: {
        page,
        limit,
        sort_by: sortBy,
        sort_order: sortOrder,
        search: search.trim(),
      },
    });

    return {
      data: res.data,
      pagination: res.pagination,
    };
  } catch (error) {
    const errMsg = error.response?.data?.message || error.message;

    throw new Error(errMsg);
  }
}

export async function fetchMyUsers() {
  try {
    const res = await api.get("/manageuser/all-users");
    return res.data;
  } catch (error) {
    const errMsg = error.response?.data?.message || error?.message;
    throw Error(errMsg);
  }
}

export async function getPendingConnections() {
  try {
    const res = await api.get("/manageuser/settings");
    // console.log(res.data);
    return res.data;
  } catch (error) {
    const errMsg = error.response?.data?.message || error?.message;
    throw Error(errMsg);
  }
}

export async function getUserInfo(userId) {
  try {
    const res = await api.get(`/manageuser/${userId}`);
    // console.log(res.data);
    return res.data;
  } catch (error) {
    const errMsg = error.response?.data?.message || error?.message;
    throw Error(errMsg);
  }
}

export async function approveWalletConnection(formData) {
  const { userId } = formData;
  try {
    const res = await api.update(`/manageuser/${userId}`, formData);
    // console.log(res.data);
    return res.data;
  } catch (error) {
    const errMsg = error.response?.data?.message || error?.message;
    throw Error(errMsg);
  }
}

export async function getUserVerifyInfo(userId) {
  try {
    const res = await api.get(`/manageuser/verify/${userId}`);
    // console.log(res.data);
    return res.data;
  } catch (error) {
    const errMsg = error.response?.data?.message || error?.message;
    throw Error(errMsg);
  }
}

export async function verifyUserAddress(formData) {
  const { userId, action } = formData;
  console.log(formData);
  try {
    const res = await api.create(`/manageuser/address/${userId}`, formData);
    // console.log(res.data);
    return res.data;
  } catch (error) {
    const errMsg = error.response?.data?.message || error?.message;
    throw Error(errMsg);
  }
}

export async function deleteAccount(userId) {
  try {
    const res = await api.delete(`/manageuser/${userId}`);
    // console.log(res.data);
    return res.data;
  } catch (error) {
    const errMsg = error.response?.data?.message || error?.message;
    throw Error(errMsg);
  }
}
