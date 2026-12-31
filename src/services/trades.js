import { APIClient } from "../helpers/api_helper";

const api = new APIClient();

export async function getAllTrades(params = {}) {
  try {
    const res = await api.get("/managetrade", {
      params: {
        page: params.page || 1,
        limit: params.limit || 50,
        sortBy: params.sortBy || "createdAt",
        sortOrder: params.sortOrder || "desc",
        search: params.search || "",
        status: params.status || "",
        assetType: params.assetType || "",
        walletName: params.walletName || "",
        userId: params.userId || "",
      },
    });

    return { data: res.data, pagination: res.pagination };
  } catch (error) {
    const errMsg = error.response?.data?.message || error.message;

    throw Error(errMsg);
  }
}

export async function getUserTrades(userId) {
  // console.log(typeof userId);
  try {
    const res = await api.get(`/managetrade/${userId}`);
    // console.log(res.data);
    return res.data;
  } catch (error) {
    const errMsg = error;
    throw Error(errMsg);
  }
}

export async function addNewTrade(formData) {
  try {
    const res = await api.create("/managetrade", formData);
    // console.log(res.data);
    return res.data;
  } catch (error) {
    const errMsg = error;
    throw Error(errMsg);
  }
}

export async function updateTrade(formData) {
  const { tradeId } = formData;
  try {
    const res = await api.update(`/managetrade/${tradeId}`, formData);
    // console.log(res.data);
    return res.data;
  } catch (error) {
    const errMsg = error;
    throw Error(errMsg);
  }
}

export async function deleteTrade(tradeId) {
  try {
    const res = await api.delete(`/managetrade/${tradeId}`);
    // console.log(res.data);
    return res.data;
  } catch (error) {
    const errMsg = error;
    throw Error(errMsg);
  }
}

export async function closeTrade(formData) {
  const { tradeId } = formData;
  try {
    const res = await api.create(`/managetrade/${tradeId}`, formData);
    // console.log(res.data);
    return res.data;
  } catch (error) {
    const errMsg = error;
    throw Error(errMsg);
  }
}
export async function closePosition(formData) {
  const { positionId } = formData;
  try {
    const res = await api.update(`/manageposition/${positionId}`, formData);
    // console.log(res.data);
    return res.data;
  } catch (error) {
    const errMsg = error;
    throw Error(errMsg);
  }
}
