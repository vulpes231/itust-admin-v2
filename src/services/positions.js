import { APIClient } from "../helpers/api_helper";

const api = new APIClient();

export async function getAllPositions(queryData = {}) {
  const {
    page = 1,
    limit = 10,
    sortBy = "createdAt",
    sortOrder = "desc",
    search = "",
    status = "",
    walletName = "",
    userId = "",
  } = queryData;

  try {
    const res = await api.get("/manageposition/", {
      params: {
        page,
        limit,
        sortBy,
        sortOrder,
        search,
        status,
        walletName,
        userId,
      },
    });

    // console.log(res);

    return res;
  } catch (error) {
    const errMsg = error.response?.data?.message || error.message;

    throw new Error(errMsg);
  }
}

export async function updatePosition(formData) {
  const { positionId } = formData;
  try {
    const res = await api.put(`/manageposition/${positionId}`, formData);
    // console.log(res.data);
    return res.data;
  } catch (error) {
    const errMsg = error;
    throw Error(errMsg);
  }
}
export async function deletePosition(positionId) {
  try {
    const res = await api.delete(`/manageposition/${positionId}`);
    // console.log(res.data);
    return res.data;
  } catch (error) {
    const errMsg = error;
    throw Error(errMsg);
  }
}

export async function exitFullPosition(positionId) {
  try {
    const res = await api.create(`/manageposition/${positionId}`);
    // console.log(res.data);
    return res.data;
  } catch (error) {
    const errMsg = error;
    throw Error(errMsg);
  }
}
