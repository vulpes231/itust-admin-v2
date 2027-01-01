import { useFormik } from "formik";
import React, { useEffect, useState, useRef, useCallback } from "react";
import { getUserAccounts } from "../../services/account";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ErrorToast, SuccessToast } from "../../Components";
import { closeTrade, getUserTrades } from "../../services/trades";
import { Col, Input, Label, Row, Spinner } from "reactstrap";
import numeral from "numeral";
import { BsToggle2Off, BsToggle2On } from "react-icons/bs";
import AsyncSelect from "react-select/async";
import { getUserInfo, getAllUsers } from "../../services/users";

const SellOrder = ({ token, order, onClose, orderData }) => {
  const [error, setError] = useState("");
  const hasAutoSelectedRef = useRef(false);

  const [selectedUserOption, setSelectedUserOption] = useState(null);

  // Search users from the backend instead of relying on
  // the first paginated list of users.
  const loadUserOptions = useCallback(
    async (search) => {
      if (!token) return [];

      try {
        const response = await getAllUsers({
          page: 1,
          limit: 20,
          search: search || "",
        });

        const users = Array.isArray(response?.data) ? response.data : [];

        return users.map((usr) => ({
          value: usr._id,
          label: `${usr?.personalInfo?.firstName || ""} ${
            usr?.personalInfo?.lastName || ""
          }${
            usr?.contactInfo?.email ? ` (${usr.contactInfo.email})` : ""
          }`.trim(),
        }));
      } catch (err) {
        console.error("Failed to search users:", err);
        return [];
      }
    },
    [token],
  );

  const mutation = useMutation({
    mutationFn: closeTrade,

    onError: (err) => setError(err.message),

    onSuccess: () => {
      setTimeout(() => {
        mutation.reset();
        onClose();
        window.location.reload();
      }, 3000);
    },
  });

  const validation = useFormik({
    enableReinitialize: true,

    initialValues: {
      userId: orderData?.userId || "",
      walletId: orderData?.wallet?.id || "",
      tradeId: orderData?._id || "",
      planId: orderData?.planId || "",
      amount: "",
      executionType: "market",
      orderType: "",
      extra: "",
      takeProfit: "",
      stopLoss: "",
      leverage: "",
      notifyUser: false,
    },

    onSubmit: (values) => {
      const formData = {
        tradeId: values.tradeId,
        userId: values.userId,
        amount: values.amount,
        notifyUser: values.notifyUser,
      };

      mutation.mutate(formData);
    },
  });

  // Keep the selected user visible when editing an existing order.
  useEffect(() => {
    if (orderData?.userId && !selectedUserOption) {
      loadUserOptions("").then((options) => {
        const existingUser = options.find(
          (option) => option.value === orderData.userId,
        );

        if (existingUser) {
          setSelectedUserOption(existingUser);
        } else {
          // Fetch the exact user independently if not in first results.
          getUserInfo(orderData.userId)
            .then((user) => {
              if (!user) return;

              setSelectedUserOption({
                value: user._id,
                label: `${user?.personalInfo?.firstName || ""} ${
                  user?.personalInfo?.lastName || ""
                }${
                  user?.contactInfo?.email ? ` (${user.contactInfo.email})` : ""
                }`.trim(),
              });
            })
            .catch(console.error);
        }
      });
    }
  }, [orderData?.userId, selectedUserOption, loadUserOptions]);

  const { data: userAccounts = [] } = useQuery({
    queryFn: () =>
      getUserAccounts({
        userId: validation.values.userId,
      }),

    queryKey: ["userAccounts", validation.values.userId],

    enabled: !!token && !!validation.values.userId,
  });

  const { data: userTrades = [] } = useQuery({
    queryFn: () => getUserTrades(validation.values.userId),

    queryKey: ["userTrades", validation.values.userId],

    enabled: !!token && !!validation.values.userId,
  });

  const { data: user = null } = useQuery({
    queryFn: () => getUserInfo(validation.values.userId),

    queryKey: ["user", validation.values.userId],

    enabled: !!token && !!validation.values.userId,
  });

  const userActivePlans = user?.activePlans || [];

  const selectedAcct = userAccounts?.find(
    (acct) => acct._id === validation.values.walletId,
  );

  const filteredTrades =
    selectedAcct?.slug === "auto"
      ? userTrades.filter(
          (trade) =>
            trade.planId?.toString() === validation.values.planId &&
            trade.status === "open",
        )
      : userTrades.filter(
          (trade) =>
            trade.wallet?.id?.toString() === validation.values.walletId &&
            trade.status === "open",
        );

  const filteredAccts = userAccounts.filter((acct) => acct.slug !== "cash");

  useEffect(() => {
    if (error) {
      const tmt = setTimeout(() => {
        setError("");
      }, 3000);

      return () => clearTimeout(tmt);
    }
  }, [error]);

  const handleUserChange = (option) => {
    setSelectedUserOption(option);

    validation.setFieldValue("userId", option?.value || "");
    validation.setFieldValue("walletId", "");
    validation.setFieldValue("planId", "");
    validation.setFieldValue("tradeId", "");

    hasAutoSelectedRef.current = false;
  };

  const handleClose = () => {
    onClose?.();
  };

  return (
    <div className="mb-3 mt-3">
      <Row className="mb-3">
        <Col>
          <Label>Select User</Label>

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

      <Row className="mb-3">
        <Col
          style={{
            display: validation.values.userId ? "block" : "none",
          }}
        >
          <Label>Select Account</Label>

          <Input
            type="select"
            onChange={(e) => {
              validation.handleChange(e);
              validation.setFieldValue("tradeId", "");
              validation.setFieldValue("planId", "");
            }}
            onBlur={validation.handleBlur}
            value={validation.values.walletId}
            name="walletId"
            className="text-capitalize"
          >
            <option value="">Select Account</option>

            {filteredAccts.map((acct) => (
              <option key={acct._id} value={acct._id}>
                {`${acct.name}: ${numeral(acct.balance?.available || 0).format(
                  "$0,0.00",
                )}`}
              </option>
            ))}
          </Input>
        </Col>
      </Row>

      <Row className="mb-3">
        <Col
          style={{
            display: selectedAcct?.slug === "auto" ? "block" : "none",
          }}
        >
          <Label>Select Plan</Label>

          <Input
            type="select"
            onChange={(e) => {
              validation.handleChange(e);
              validation.setFieldValue("tradeId", "");
            }}
            onBlur={validation.handleBlur}
            value={validation.values.planId}
            name="planId"
            className="text-capitalize"
          >
            <option value="">Select Plan</option>

            {userActivePlans.map((plan) => (
              <option key={plan._id} value={plan.planId}>
                {`${plan.name}: ${numeral(plan.balance?.available || 0).format(
                  "$0,0.00",
                )}`}
              </option>
            ))}
          </Input>
        </Col>
      </Row>

      <Row className="mb-3">
        <Col
          style={{
            display: validation.values.walletId ? "block" : "none",
          }}
        >
          <Label>Select Asset</Label>

          <Input
            type="select"
            onChange={validation.handleChange}
            onBlur={validation.handleBlur}
            value={validation.values.tradeId}
            name="tradeId"
            className="text-capitalize"
          >
            <option value="">Select Asset</option>

            {filteredTrades.map((trade) => (
              <option key={trade._id} value={trade._id}>
                {`${trade.asset?.name || "Unknown Asset"}: ${numeral(
                  trade.performance?.currentValue || 0,
                ).format("$0,0.00")}`}
              </option>
            ))}
          </Input>
        </Col>
      </Row>

      <Row className="mb-3">
        <Col>
          <Label>Order Type</Label>

          <Input
            type="select"
            onChange={validation.handleChange}
            onBlur={validation.handleBlur}
            value={validation.values.executionType}
            name="executionType"
          >
            <option value="">Select Order Type</option>
            <option value="market">Market Order</option>
          </Input>
        </Col>

        {validation.values.orderType === "leverage" && (
          <Col>
            <Label>Leverage</Label>

            <Input
              type="select"
              onChange={validation.handleChange}
              onBlur={validation.handleBlur}
              value={validation.values.leverage}
              name="leverage"
            >
              <option value="">Select Leverage</option>
              <option value="1">1x</option>
              <option value="10">10x</option>
              <option value="20">20x</option>
              <option value="50">50x</option>
            </Input>
          </Col>
        )}

        {validation.values.orderType === "takeprofit" && (
          <Col>
            <Label>Take Profit Point</Label>

            <Input
              type="text"
              onChange={validation.handleChange}
              onBlur={validation.handleBlur}
              value={validation.values.takeProfit}
              name="takeProfit"
              autoComplete="off"
            />
          </Col>
        )}

        {validation.values.orderType === "stoploss" && (
          <Col>
            <Label>Stop Loss Point</Label>

            <Input
              type="text"
              onChange={validation.handleChange}
              onBlur={validation.handleBlur}
              value={validation.values.stopLoss}
              name="stopLoss"
              autoComplete="off"
            />
          </Col>
        )}
      </Row>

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
            placeholder="$0.00"
          />
        </Col>
      </Row>

      <div className="d-flex align-items-center justify-content-between py-2">
        <Label>Notify User</Label>

        <div
          role="button"
          tabIndex={0}
          onClick={() => {
            validation.setFieldValue(
              "notifyUser",
              !validation.values.notifyUser,
            );
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();

              validation.setFieldValue(
                "notifyUser",
                !validation.values.notifyUser,
              );
            }
          }}
        >
          {validation.values.notifyUser ? (
            <BsToggle2On size={20} className="text-success" />
          ) : (
            <BsToggle2Off size={20} />
          )}
        </div>
      </div>

      <Row>
        <div className="d-flex align-items-center gap-2">
          <button
            className="btn btn-info"
            type="button"
            onClick={(e) => {
              e.preventDefault();
              validation.submitForm();
            }}
            disabled={mutation.isPending || !validation.values.tradeId}
          >
            {mutation.isPending && (
              <Spinner size="sm" className="me-2">
                Loading...
              </Spinner>
            )}
            Close Trade
          </button>

          <button
            type="button"
            onClick={handleClose}
            className="btn btn-danger"
          >
            Cancel
          </button>
        </div>
      </Row>

      {error && (
        <ErrorToast
          errMsg={error}
          isOpen={!!error}
          onClose={() => setError("")}
        />
      )}

      {mutation.isSuccess && (
        <SuccessToast
          msg="Trade closed successfully."
          isOpen={mutation.isSuccess}
          onClose={() => mutation.reset()}
        />
      )}
    </div>
  );
};

export default SellOrder;
