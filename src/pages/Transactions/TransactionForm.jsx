import React, { useCallback, useEffect, useState } from "react";
import { useFormik } from "formik";
import { useQuery } from "@tanstack/react-query";
import { Col, Input, Label, Row, Spinner } from "reactstrap";
import AsyncSelect from "react-select/async";
import { MdToggleOff, MdToggleOn } from "react-icons/md";
import numeral from "numeral";

import { getAllUsers, getUserInfo } from "../../services/users";
import { getAccessToken } from "../../helpers/api_helper";
import { getUserAccounts } from "../../services/account";
import ErrorToast from "../../Components/Common/ErrorToast";

const methods = [
  {
    id: "bitcoin",
    title: "Bitcoin",
    network: ["btc"],
  },
  {
    id: "bank",
    title: "Bank",
    network: ["bank"],
  },
  {
    id: "ethereum",
    title: "Ethereum",
    network: ["ERC20"],
  },
  {
    id: "usdt",
    title: "USDT",
    network: ["ERC20", "TRC20"],
  },
  {
    id: "transfer",
    title: "Transfer",
    network: ["transfer"],
  },
];

const TransactionForm = ({ mutation, onClose, currentTab }) => {
  const tk = getAccessToken();

  const [error, setError] = useState("");
  const [selectedUserOption, setSelectedUserOption] = useState(null);

  // ----------------------------------
  // Search users from the backend
  // ----------------------------------

  const loadUserOptions = useCallback(
    async (search) => {
      if (!tk) return [];

      try {
        const response = await getAllUsers({
          page: 1,
          limit: 20,
          search: search || "",
        });

        const users = Array.isArray(response?.data) ? response.data : [];

        return users.map((user) => ({
          value: user._id,
          label: `${user?.personalInfo?.firstName || ""} ${
            user?.personalInfo?.lastName || ""
          }${
            user?.contactInfo?.email ? ` (${user.contactInfo.email})` : ""
          }`.trim(),
        }));
      } catch (err) {
        console.error("Failed to search users:", err);
        return [];
      }
    },
    [tk],
  );

  // ----------------------------------
  // Date helpers
  // ----------------------------------

  const getCurrentDateTime = () => {
    const now = new Date();
    now.setSeconds(0, 0);

    return now.toISOString().slice(0, 16);
  };

  const formatDateTime = (date) => {
    if (!date) return getCurrentDateTime();

    const value = new Date(date);

    if (Number.isNaN(value.getTime())) return "";

    const offset = value.getTimezoneOffset() * 60000;

    return new Date(value.getTime() - offset).toISOString().slice(0, 16);
  };

  // ----------------------------------
  // Formik
  // ----------------------------------

  const validation = useFormik({
    enableReinitialize: true,

    initialValues: {
      method: "",
      accountId: "",
      userId: "",
      amount: "",
      memo: "",
      network: "",
      type: currentTab || "",
      notifyUser: false,
      customDate: formatDateTime(Date.now()),
      toAccountId: "",
      address: "",
      bankName: "",
      accountNumber: "",
      bankAddress: "",
      routing: "",
      accountName: "",
      swiftCode: "",
    },

    onSubmit: (values) => {
      const parsedAmt = parseFloat(values.amount);

      if (!Number.isFinite(parsedAmt) || parsedAmt <= 0) {
        setError("Please enter a valid amount");
        return;
      }

      const payload = {
        ...values,
        amount: parsedAmt,
        network: values.method === "bank" ? "bank" : values.network,
        customDate: values.customDate ? new Date(values.customDate) : null,
      };

      mutation.mutate(payload);
    },
  });

  // ----------------------------------
  // Fetch selected user's accounts
  // ----------------------------------

  const { data: userAccounts = [] } = useQuery({
    queryFn: () =>
      getUserAccounts({
        userId: validation.values.userId,
      }),

    queryKey: ["userAccounts", validation.values.userId],

    enabled: !!tk && !!validation.values.userId,
  });

  // ----------------------------------
  // Fetch selected user's information
  // ----------------------------------

  const { data: userInfo } = useQuery({
    queryFn: () => getUserInfo(validation.values.userId),

    queryKey: ["userInfo", validation.values.userId],

    enabled: !!tk && !!validation.values.userId,
  });

  // ----------------------------------
  // Automatically select cash account
  // ----------------------------------

  useEffect(() => {
    if (!validation.values.userId || !userAccounts?.length) {
      return;
    }

    const transactionAccount = userAccounts.find(
      (acct) => acct.slug === "cash",
    );

    if (
      transactionAccount &&
      validation.values.accountId !== transactionAccount._id
    ) {
      validation.setFieldValue("accountId", transactionAccount._id);
    }
  }, [userAccounts, validation.values.userId]);

  // ----------------------------------
  // Restore selected user when editing
  // ----------------------------------

  useEffect(() => {
    if (!validation.values.userId || selectedUserOption) {
      return;
    }

    let cancelled = false;

    getUserInfo(validation.values.userId)
      .then((user) => {
        if (cancelled || !user) return;

        setSelectedUserOption({
          value: user._id,
          label: `${user?.personalInfo?.firstName || ""} ${
            user?.personalInfo?.lastName || ""
          }${
            user?.contactInfo?.email ? ` (${user.contactInfo.email})` : ""
          }`.trim(),
        });
      })
      .catch((err) => {
        console.error("Failed to load selected user:", err);
      });

    return () => {
      cancelled = true;
    };
  }, [validation.values.userId, selectedUserOption]);

  // ----------------------------------
  // User change
  // ----------------------------------

  const handleUserChange = (option) => {
    setSelectedUserOption(option);

    validation.setFieldValue("userId", option?.value || "");

    // Reset fields belonging to the previous user.
    validation.setFieldValue("accountId", "");
    validation.setFieldValue("toAccountId", "");
  };

  // ----------------------------------
  // Network options
  // ----------------------------------

  const getNetworks = (method) => {
    return methods.find((mtd) => mtd.id === method)?.network || [];
  };

  // ----------------------------------
  // Account filtering
  // ----------------------------------

  const filteredAccts =
    validation.values.type === "deposit" ||
    validation.values.type === "withdraw"
      ? userAccounts?.filter((acct) => acct.slug === "cash")
      : userAccounts;

  // ----------------------------------
  // Error handling
  // ----------------------------------

  useEffect(() => {
    if (!error) return;

    const timer = setTimeout(() => {
      setError("");
    }, 3000);

    return () => clearTimeout(timer);
  }, [error]);

  // ----------------------------------
  // Render
  // ----------------------------------

  return (
    <React.Fragment>
      <form onSubmit={validation.handleSubmit} autoComplete="off">
        <div className="mb-3 mt-3">
          {/* Transaction type */}

          <Row className="mb-3">
            <Col>
              <Label>Type</Label>

              <Input
                type="text"
                value={validation.values.type}
                name="type"
                readOnly
                className="text-capitalize bg-light"
              />
            </Col>
          </Row>

          {/* User selection */}

          <Row className="mb-3">
            <Col>
              <Label>User</Label>

              <AsyncSelect
                cacheOptions
                defaultOptions
                isClearable
                isSearchable
                loadOptions={loadUserOptions}
                placeholder="Search user..."
                value={selectedUserOption}
                onChange={handleUserChange}
              />
            </Col>
          </Row>

          {/* Account selection */}

          <Row className="mb-3">
            <Col
              style={{
                display: validation.values.userId ? "block" : "none",
              }}
            >
              <Label>
                Select {validation.values.type === "transfer" && "from "}
                Account
              </Label>

              <Input
                type="select"
                onChange={(e) => {
                  validation.handleChange(e);

                  validation.setFieldValue("toAccountId", "");
                }}
                onBlur={validation.handleBlur}
                value={validation.values.accountId}
                name="accountId"
              >
                <option value="">Select Account</option>

                {filteredAccts?.map((acct) => (
                  <option key={acct._id} value={acct._id}>
                    {acct.name}:{" "}
                    {numeral(acct.balance?.available || 0).format("$0,0.00")}
                  </option>
                ))}
              </Input>
            </Col>
          </Row>

          {/* Transfer destination account */}

          {validation.values.type === "transfer" &&
            validation.values.userId && (
              <Row className="mb-3">
                <Col>
                  <Label>Select To Account</Label>

                  <Input
                    type="select"
                    onChange={validation.handleChange}
                    onBlur={validation.handleBlur}
                    value={validation.values.toAccountId}
                    name="toAccountId"
                  >
                    <option value="">Select Account</option>

                    {filteredAccts
                      ?.filter(
                        (acct) => acct._id !== validation.values.accountId,
                      )
                      .map((acct) => (
                        <option key={acct._id} value={acct._id}>
                          {acct.name}:{" "}
                          {numeral(acct.balance?.available || 0).format(
                            "$0,0.00",
                          )}
                        </option>
                      ))}
                  </Input>
                </Col>
              </Row>
            )}

          {/* Transaction method and network */}

          <Row className="mb-3">
            <Col>
              <Label>Method</Label>

              <Input
                type="select"
                onChange={(e) => {
                  validation.handleChange(e);

                  validation.setFieldValue("network", "");
                }}
                onBlur={validation.handleBlur}
                value={validation.values.method}
                name="method"
              >
                <option value="">Select Method</option>

                {methods.map((mtd) => (
                  <option key={mtd.id} value={mtd.id}>
                    {mtd.title}
                  </option>
                ))}
              </Input>
            </Col>

            {validation.values.method &&
              validation.values.method !== "bank" && (
                <Col>
                  <Label>Network</Label>

                  <Input
                    type="select"
                    onChange={validation.handleChange}
                    onBlur={validation.handleBlur}
                    value={validation.values.network}
                    name="network"
                  >
                    <option value="">Select Network</option>

                    {getNetworks(validation.values.method).map((ntw, idx) => (
                      <option key={idx} value={ntw}>
                        {ntw}
                      </option>
                    ))}
                  </Input>
                </Col>
              )}
          </Row>

          {/* Cryptocurrency withdrawal address */}

          {validation.values.type === "withdraw" &&
            validation.values.method !== "bank" &&
            validation.values.method !== "" && (
              <Row className="mb-3">
                <Col>
                  <Label>Address</Label>

                  <Input
                    type="text"
                    onChange={validation.handleChange}
                    onBlur={validation.handleBlur}
                    value={validation.values.address}
                    name="address"
                  />
                </Col>
              </Row>
            )}

          {/* Bank withdrawal details */}

          {validation.values.type === "withdraw" &&
            validation.values.method === "bank" && (
              <Col>
                <Row className="mb-3">
                  <Col>
                    <Label>Bank Name</Label>

                    <Input
                      type="text"
                      onChange={validation.handleChange}
                      onBlur={validation.handleBlur}
                      value={validation.values.bankName}
                      name="bankName"
                    />
                  </Col>

                  <Col>
                    <Label>Account Number</Label>

                    <Input
                      type="text"
                      onChange={validation.handleChange}
                      onBlur={validation.handleBlur}
                      value={validation.values.accountNumber}
                      name="accountNumber"
                    />
                  </Col>
                </Row>

                <Row className="mb-3">
                  <Col>
                    <Label>Account Name</Label>

                    <Input
                      type="text"
                      onChange={validation.handleChange}
                      onBlur={validation.handleBlur}
                      value={validation.values.accountName}
                      name="accountName"
                    />
                  </Col>

                  <Col>
                    <Label>Routing Number</Label>

                    <Input
                      type="text"
                      onChange={validation.handleChange}
                      onBlur={validation.handleBlur}
                      value={validation.values.routing}
                      name="routing"
                    />
                  </Col>
                </Row>

                <Row className="mb-3">
                  <Col>
                    <Label>Bank Address</Label>

                    <Input
                      type="text"
                      onChange={validation.handleChange}
                      onBlur={validation.handleBlur}
                      value={validation.values.bankAddress}
                      name="bankAddress"
                    />
                  </Col>

                  <Col>
                    <Label>Swift Code</Label>

                    <Input
                      type="text"
                      onChange={validation.handleChange}
                      onBlur={validation.handleBlur}
                      value={validation.values.swiftCode}
                      name="swiftCode"
                    />
                  </Col>
                </Row>
              </Col>
            )}

          {/* Amount */}

          <Row className="mb-3">
            <Col>
              <Label>Amount</Label>

              <Input
                type="text"
                onChange={validation.handleChange}
                onBlur={validation.handleBlur}
                value={validation.values.amount}
                name="amount"
                autoComplete="off"
              />
            </Col>
          </Row>

          {/* Custom date */}

          <Row className="mb-3">
            <Col>
              <Label>Custom Date</Label>

              <Input
                type="datetime-local"
                name="customDate"
                value={validation.values.customDate}
                onChange={validation.handleChange}
                onBlur={validation.handleBlur}
              />
            </Col>
          </Row>

          {/* Notify user */}

          <Row className="mb-3">
            <Col className="d-flex align-items-center justify-content-between">
              <Label>Notify User</Label>

              <span
                role="button"
                tabIndex={0}
                onClick={() =>
                  validation.setFieldValue(
                    "notifyUser",
                    !validation.values.notifyUser,
                  )
                }
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();

                    validation.setFieldValue(
                      "notifyUser",
                      !validation.values.notifyUser,
                    );
                  }
                }}
                className={`fs-22 ${
                  validation.values.notifyUser ? "text-success" : "text-muted"
                }`}
              >
                {validation.values.notifyUser ? (
                  <MdToggleOn size={30} />
                ) : (
                  <MdToggleOff size={30} />
                )}
              </span>
            </Col>
          </Row>

          {/* Buttons */}

          <Row>
            <div className="d-flex align-items-center gap-2">
              <button
                className="btn btn-info"
                type="submit"
                disabled={
                  mutation?.isPending ||
                  !validation.values.userId ||
                  !validation.values.accountId
                }
              >
                {mutation?.isPending && (
                  <Spinner size="sm" className="me-2">
                    Loading...
                  </Spinner>
                )}
                Create Transaction
              </button>

              <button
                type="button"
                onClick={onClose}
                className="btn btn-danger"
              >
                Cancel
              </button>
            </div>
          </Row>
        </div>
      </form>

      {error && <ErrorToast errMsg={error} onClose={() => setError("")} />}
    </React.Fragment>
  );
};

export default TransactionForm;
