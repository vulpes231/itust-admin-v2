import { APIClient } from "../helpers/api_helper";

const api = new APIClient();

export async function manageUserBankLock(formData) {
  const { userId } = formData;
  try {
    const res = await api.update(`/managebank/${userId}`, formData);

    return res.data;
  } catch (error) {
    const errMsg = error.response?.data?.message || error?.message;
    throw Error(errMsg);
  }
}
