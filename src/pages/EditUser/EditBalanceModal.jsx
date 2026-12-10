import { useMutation } from "@tanstack/react-query";
import { useFormik } from "formik";
import numeral from "numeral";
import React, { useEffect, useState } from "react";
import {
  Input,
  Label,
  Modal,
  ModalBody,
  ModalHeader,
  Row,
  Spinner,
} from "reactstrap";
import {
  updateMaxleverage,
  updateWalletBalance,
  updateWalletLock,
} from "../../services/wallet";
import ErrorToast from "../../Components/Common/ErrorToast";
import SuccessToast from "../../Components/Common/SuccessToast";
import { FaToggleOff, FaToggleOn } from "react-icons/fa";

const EditBalanceModal = ({ isOpen, handleToggle, walletData }) => {
  const [error, setError] = useState("");
  const [leverage, setLeverage] = useState("");
  const [editLock, setEditLock] = useState(false);
  const [editLeverage, setEditLeverage] = useState(false);

  const mutation = useMutation({
    mutationFn: updateWalletBalance,
    onError: (err) => setError(err.message),
    onSuccess: () => {
      setTimeout(() => {
        handleToggle();
        window.location.reload();
      }, 2000);
    },
  });

  const lockMutation = useMutation({
    mutationFn: updateWalletLock,
    onError: (err) => setError(err.message),
    onSuccess: () => {
      setTimeout(() => {
        handleToggle();
        window.location.reload();
      }, 2000);
    },
  });

  const leverageMutation = useMutation({
    mutationFn: updateMaxleverage,
    onError: (err) => setError(err.message),
    onSuccess: () => {
      setTimeout(() => {
        handleToggle();
        window.location.reload();
      }, 2000);
    },
  });

  const validation = useFormik({
    enableReinitialize: true,
    initialValues: {
      amount: "",
      action: "",
      walletId: "",
      locked: walletData?.isLocked || false,
      message: walletData?.lockedMessage || "",
      account: "",
    },
    onSubmit: (values) => {
      if (!walletData) {
        setError("Wallet data not set!");
      }
      values.walletId = walletData._id;

      console.log(values);

      // mutation.mutate(values);
    },
  });

  useEffect(() => {
    if (error) {
      const tmt = setTimeout(() => {
        setError("");
      }, 3000);
      return () => clearTimeout(tmt);
    }
  }, [error]);

  // console.log(walletData);

  useEffect(() => {
    if (editLeverage) {
      setLeverage(walletData?.maxLeverage?.toString() || "");
    }
  }, [editLeverage, walletData?.maxLeverage]);

  return (
    <Modal centered isOpen={isOpen} toggle={handleToggle}>
      <ModalHeader toggle={handleToggle}>
        <span className="text-capitalize">
          {" "}
          Edit {walletData?.name} Balance
        </span>
      </ModalHeader>
      <ModalBody>
        <div className="d-flex flex-column mb-4 fs-16 gap-2">
          <span>
            Total:{" "}
            <b> {numeral(walletData?.balance?.total).format("$0,0.00")}</b>
          </span>
          <span className="text-muted">
            Available:{" "}
            <b> {numeral(walletData?.balance?.available).format("$0,0.00")}</b>
          </span>
          <div className="d-flex gap-2">
            <button
              type="button"
              onClick={() => setEditLock(!editLock)}
              className="btn btn-sm btn-secondary"
            >
              {!editLock ? "Show" : "Hide"} Lock Setting
            </button>
            <button
              type="button"
              onClick={() => setEditLeverage(!editLeverage)}
              className="btn btn-sm btn-secondary"
            >
              Edit Maximum Leverage
            </button>
          </div>
        </div>

        {editLeverage && (
          <div className="p-2 d-flex flex-column">
            <hr />
            <div>
              <Label>Maximum Leverage</Label>
              <Input
                type="text"
                onChange={(e) => setLeverage(e.target.value)}
                value={leverage}
                name="leverage"
              />
            </div>
            <div>
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();

                  const data = { walletId: walletData?._id, leverage };
                  // console.log(data);

                  leverageMutation.mutate(data);
                }}
                className="btn btn-secondary mt-2 d-flex align-items-center gap-2"
              >
                {" "}
                {leverageMutation.isPending && <Spinner size={"sm"} />} Save
              </button>
            </div>
            <hr />
          </div>
        )}

        <form
          action=""
          onSubmit={(e) => {
            e.preventDefault();
            validation.handleSubmit();
          }}
          className="p-4"
        >
          <div className={!editLock ? "d-block" : "d-none"}>
            <Row>
              <Label>Type</Label>
              <Input
                type="select"
                name="action"
                value={validation.values.action}
                onChange={validation.handleChange}
              >
                <option value="">Select Action</option>
                <option value="add">Add</option>
                <option value="subtract">Subtract</option>
                <option value="set">Set</option>
              </Input>
            </Row>
            {validation.values.action === "set" && (
              <Row>
                <Label>Account Balance</Label>
                <Input
                  type="select"
                  name="account"
                  value={validation.values.account}
                  onChange={validation.handleChange}
                >
                  <option value="">Select Account</option>
                  <option value="total">Total</option>
                  <option value="available">Available</option>
                  {/* <option value="set">Set</option> */}
                </Input>
              </Row>
            )}
            <Row className="mt-3">
              <Label>Amount</Label>
              <Input
                type="text"
                name="amount"
                value={validation.values.amount}
                onChange={validation.handleChange}
                autoComplete="off"
              />
            </Row>

            <Row className="mt-3">
              <button
                type="submit"
                className="btn btn-secondary d-flex align-items-center gap-2 justify-content-center"
                disabled={mutation.isPending}
              >
                {mutation.isPending && <Spinner size={"sm"} />}{" "}
                <span>Submit</span>
              </button>
            </Row>
          </div>

          <div className={editLock ? "d-block" : "d-none"}>
            <Row className="mt-3">
              <div className="d-flex align-items-center justify-content-between">
                <Label>
                  Account Lock {validation.values.locked ? "On" : "Off"}
                </Label>
                <button
                  type="button"
                  className="bg-transparent border-0"
                  onClick={(e) => {
                    e.preventDefault();
                    validation.setFieldValue(
                      "locked",
                      !validation.values.locked,
                    );
                  }}
                >
                  {validation.values.locked ? (
                    <FaToggleOn size={20} className="text-success" />
                  ) : (
                    <FaToggleOff size={20} />
                  )}
                </button>
              </div>
            </Row>
            <Row className="mt-3">
              <Label>Message</Label>
              <Input
                type="text"
                value={validation.values.message}
                onChange={validation.handleChange}
                name="message"
              />
              <button
                type="button"
                className="btn btn-secondary mt-3 d-flex align-items-center gap-2 justify-content-center"
                onClick={(e) => {
                  e.preventDefault();
                  if (!walletData) {
                    setError("Wallet ID required!");
                    return;
                  }
                  const walletId = walletData?._id;
                  const message = validation.values.message;
                  const isLocked = validation.values.locked;

                  // console.log(walletId, message, isLocked);

                  const form = { walletId, message, isLocked };

                  console.log("form data:", form);

                  lockMutation.mutate(form);
                }}
                disabled={lockMutation.isPending}
              >
                {lockMutation.isPending && <Spinner size={"sm"} />} Save Lock
                Info
              </button>
            </Row>
          </div>
        </form>
      </ModalBody>
      {error && (
        <ErrorToast
          isOpen={!!error}
          errMsg={error}
          onClose={() => setError("")}
        />
      )}
      {mutation.isSuccess && (
        <SuccessToast
          isOpen={mutation.isSuccess}
          msg={`${walletData?.slug} balance updated.`}
          onClose={() => mutation.reset()}
        />
      )}
      {lockMutation.isSuccess && (
        <SuccessToast
          isOpen={lockMutation.isSuccess}
          msg={`${walletData?.slug} lock updated.`}
          onClose={() => lockMutation.reset()}
        />
      )}

      {leverageMutation.isSuccess && (
        <SuccessToast
          isOpen={leverageMutation.isSuccess}
          msg={`maximum leverage updated.`}
          onClose={() => leverageMutation.reset()}
        />
      )}
    </Modal>
  );
};

export default EditBalanceModal;
