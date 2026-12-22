import { useMutation } from "@tanstack/react-query";
import React, { useEffect, useState } from "react";
import { FaToggleOff, FaToggleOn } from "react-icons/fa6";
import { Label } from "reactstrap";
import { manageUserBankLock } from "../../services/managebank";
import { ErrorToast, SuccessToast } from "../../Components";

const ManageBank = ({ user }) => {
  const [isLocked, setIsLocked] = useState(user?.isBankingLocked ?? false);

  // Keep local state synchronized when user data changes
  useEffect(() => {
    setIsLocked(user?.isBankingLocked ?? false);
  }, [user?.isBankingLocked]);

  const mutation = useMutation({
    mutationFn: manageUserBankLock,

    onSuccess: (data, variables) => {
      setIsLocked(variables.isLocked);
      SuccessToast(
        `Bank operations successfully ${
          variables.isLocked ? "locked" : "unlocked"
        }.`,
      );
    },

    onError: (error) => {
      ErrorToast(
        error?.response?.data?.message ||
          error?.message ||
          "Unable to update bank operations.",
      );
    },
  });

  const handleToggle = () => {
    const nextState = !isLocked;

    mutation.mutate({
      userId: user?._id,
      isLocked: nextState,
    });
  };

  return (
    <div>
      <hr />

      <div className="d-flex align-items-center justify-content-between">
        <Label className="mb-0">
          Bank Operations Locked ({isLocked ? "Yes" : "No"})
        </Label>

        <button
          disabled={mutation.isPending || !user?._id}
          className="bg-transparent border-0 p-0"
          type="button"
          onClick={handleToggle}
          title={isLocked ? "Unlock bank operations" : "Lock bank operations"}
        >
          {isLocked ? (
            <FaToggleOn
              size={24}
              className={mutation.isPending ? "text-secondary" : "text-success"}
            />
          ) : (
            <FaToggleOff
              size={24}
              className={mutation.isPending ? "text-secondary" : "text-dark"}
            />
          )}
        </button>
      </div>

      {mutation.isPending && (
        <small className="text-muted">Updating bank operations...</small>
      )}
    </div>
  );
};

export default ManageBank;
