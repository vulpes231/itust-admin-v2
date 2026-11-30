import { APIClient } from "../helpers/api_helper";

const api = new APIClient();

export async function getAllTransactions(params = {}) {
  try {
    const res = await api.get("/managetrans", {
      params: {
        page: params.page || 1,
        limit: params.limit || 10,
        sortBy: params.sortBy || "createdAt",
        sortOrder: params.sortOrder || "desc",
        type: params.type || "",
        status: params.status || "",
        account: params.account || "",
        search: params.search || "",
      },
    });

    return { data: res.data, pagination: res.pagination };
  } catch (error) {
    const errMsg = error.response?.data?.message || error.message;

    throw Error(errMsg);
  }
}

export async function updateTransaction(transactionData) {
  const { transactionId } = transactionData;
  try {
    const res = await api.put(`/managetrans/${transactionId}`, transactionData);
    // console.log(res.data);
    return res.data;
  } catch (error) {
    const errMsg = error;
    throw Error(errMsg);
  }
}
export async function updateTransactionInfo(transactionData) {
  const { transactionId } = transactionData;
  try {
    const res = await api.create(
      `/managetrans/${transactionId}`,
      transactionData,
    );
    // console.log(res.data);
    return res.data;
  } catch (error) {
    const errMsg = error;
    throw Error(errMsg);
  }
}

export async function updateTransactionStatus(formData) {
  const { transactionId } = formData;

  console.log(transactionId, "tId");
  try {
    const res = await api.update(`/managetrans/${transactionId}`, formData);
    return res.data;
  } catch (error) {
    const errMsg = error;
    throw Error(errMsg);
  }
}
export async function createTransaction(formData) {
  try {
    const res = await api.create(`/managetrans`, formData);
    // console.log(res.data);
    return res.data;
  } catch (error) {
    const errMsg = error;
    throw Error(errMsg);
  }
}

export async function removeTransaction(transactionId) {
  try {
    const res = await api.delete(`/managetrans/${transactionId}`);
    // console.log(res.data);
    return res.data;
  } catch (error) {
    const errMsg = error;
    throw Error(errMsg);
  }
}
