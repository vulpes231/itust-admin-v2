import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import React, { useState } from "react";
import { getUserTierInfo, resetUserTier } from "../../services/tier";
import { ErrorToast, SuccessToast } from "../../Components";
import { Spinner } from "reactstrap";

const ManageTier = ({ userId }) => {
  const queryClient = useQueryClient();

  const [error, setError] = useState("");
  const [showTierInfo, setShowTierInfo] = useState(false);

  const {
    data: response,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["tierInfo", userId],
    queryFn: () => getUserTierInfo({ userId }),
    enabled: !!userId,
  });

  const tierInfo = response?.tierInformation || {};
  const balance = response?.balance || {};
  const accountTier = response?.accountTier || {};
  const allTiers = response?.allTiers || [];

  const resetMutation = useMutation({
    mutationFn: resetUserTier,

    onError: (err) => {
      setError(err.message || "Failed to reset user tier");
    },

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["tierInfo", userId],
      });

      await queryClient.invalidateQueries({
        queryKey: ["user", userId],
      });

      await queryClient.invalidateQueries({
        queryKey: ["users"],
      });
    },
  });

  const handleReset = () => {
    if (!userId) {
      setError("User ID required!");
      return;
    }

    if (
      !window.confirm(
        "Are you sure you want to recalculate this user's current tier using their current balance? This operation can downgrade their tier.",
      )
    ) {
      return;
    }

    resetMutation.mutate({ userId });
  };

  const formatCurrency = (value) => {
    return Number(value || 0).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  return (
    <div className="mt-4">
      <div className="d-flex align-items-center gap-2 justify-content-between flex-wrap">
        <h4>Manage Tier</h4>

        <div className="d-flex align-items-center gap-2">
          <button
            type="button"
            className="btn btn-outline-primary"
            onClick={() => {
              setShowTierInfo(!showTierInfo);

              if (!showTierInfo) {
                refetch();
              }
            }}
          >
            {showTierInfo ? "Hide Tier Status" : "Show Tier Status"}
          </button>

          <button
            type="button"
            className="btn btn-primary"
            onClick={handleReset}
            disabled={resetMutation.isPending || isLoading}
          >
            {resetMutation.isPending && <Spinner size="sm" className="me-2" />}
            Reset Tier Status
          </button>
        </div>
      </div>

      {showTierInfo && (
        <div className="mt-4">
          {isLoading ? (
            <div className="text-center py-4">
              <Spinner />
              <p className="mt-2">Loading tier information...</p>
            </div>
          ) : isError ? (
            <div className="alert alert-danger">
              Failed to load tier information.
              <button className="btn btn-sm btn-link" onClick={() => refetch()}>
                Retry
              </button>
            </div>
          ) : (
            <>
              {/* Balance Information */}
              <div className="card mb-3">
                <div className="card-body">
                  <h5 className="mb-3">Financial Information</h5>

                  <div className="row">
                    <div className="col-md-4 mb-3">
                      <small className="text-muted">Total Balance</small>
                      <h5>${formatCurrency(balance.totalBalance)}</h5>
                    </div>

                    <div className="col-md-4 mb-3">
                      <small className="text-muted">Current Tier</small>
                      <h5>{tierInfo.currentTier?.title || "No Tier"}</h5>
                    </div>

                    <div className="col-md-4 mb-3">
                      <small className="text-muted">Qualified Tier</small>
                      <h5>{tierInfo.qualifiedTier?.title || "No Tier"}</h5>
                    </div>
                  </div>
                </div>
              </div>

              {/* Tier Status */}
              <div className="card mb-3">
                <div className="card-body">
                  <h5 className="mb-3">Tier Status</h5>

                  <div className="row">
                    <div className="col-md-4 mb-3">
                      <small className="text-muted">Stored Tier Level</small>
                      <h4>{tierInfo.currentTierNumber || 0}</h4>
                    </div>

                    <div className="col-md-4 mb-3">
                      <small className="text-muted">Eligible Tier Level</small>
                      <h4>{tierInfo.eligibleTierNumber || 0}</h4>
                    </div>

                    <div className="col-md-4 mb-3">
                      <small className="text-muted">Next Tier</small>
                      <h5>{tierInfo.nextTier?.title || "Maximum Tier"}</h5>
                    </div>
                  </div>

                  <div className="mt-2">
                    {tierInfo.requiresReset ? (
                      <div className="alert alert-warning mb-0">
                        User's stored tier does not match their current balance
                        qualification.
                      </div>
                    ) : (
                      <div className="alert alert-success mb-0">
                        User's current tier matches their balance qualification.
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Current Tier Details */}
              {tierInfo.currentTier && (
                <div className="card mb-3">
                  <div className="card-body">
                    <h5>Current Tier Details</h5>

                    <p>
                      <strong>Title:</strong> {tierInfo.currentTier.title}
                    </p>

                    <p>
                      <strong>Tag:</strong> {tierInfo.currentTier.tag}
                    </p>

                    <p>
                      <strong>Threshold:</strong> $
                      {formatCurrency(tierInfo.currentTier.threshold)}
                    </p>

                    <p>
                      <strong>Minimum Deposit:</strong> $
                      {formatCurrency(tierInfo.currentTier.minDeposit)}
                    </p>

                    <p>
                      <strong>Features:</strong>
                    </p>

                    <ul>
                      {tierInfo.currentTier.features?.map((feature, index) => (
                        <li key={index}>{feature}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {/* Next Tier Details */}
              {tierInfo.nextTier && (
                <div className="card mb-3">
                  <div className="card-body">
                    <h5>Next Tier Requirements</h5>

                    <p>
                      <strong>Tier:</strong> {tierInfo.nextTier.title}
                    </p>

                    <p>
                      <strong>Required Balance:</strong> $
                      {formatCurrency(tierInfo.nextTier.threshold)}
                    </p>

                    <p>
                      <strong>Remaining Balance:</strong> $
                      {formatCurrency(
                        Math.max(
                          0,
                          Number(tierInfo.nextTier.threshold || 0) -
                            Number(balance.totalBalance || 0),
                        ),
                      )}
                    </p>
                  </div>
                </div>
              )}

              {/* Withdrawal Code */}
              <div className="card mb-3">
                <div className="card-body">
                  <h5>Withdrawal Code Configuration</h5>

                  <p>
                    <strong>Code Activated:</strong>{" "}
                    {accountTier.isCodeActivated ? "Yes" : "No"}
                  </p>

                  <p>
                    <strong>Withdrawal Code:</strong>{" "}
                    {accountTier.withdrawalCode || "Not configured"}
                  </p>
                </div>
              </div>

              {/* All Tiers */}
              <div className="card">
                <div className="card-body">
                  <h5 className="mb-3">All User Tiers</h5>

                  <div className="table-responsive">
                    <table className="table table-bordered table-hover">
                      <thead>
                        <tr>
                          <th>#</th>
                          <th>Tier</th>
                          <th>Tag</th>
                          <th>Threshold</th>
                          <th>Minimum Deposit</th>
                          <th>Status</th>
                        </tr>
                      </thead>

                      <tbody>
                        {allTiers.map((tier, index) => (
                          <tr key={tier._id || tier.tag}>
                            <td>{index + 1}</td>
                            <td>{tier.title}</td>
                            <td>{tier.tag}</td>
                            <td>${formatCurrency(tier.threshold)}</td>
                            <td>${formatCurrency(tier.minDeposit)}</td>
                            <td>
                              {index + 1 === tierInfo.currentTierNumber ? (
                                <span className="badge bg-primary">
                                  Current
                                </span>
                              ) : index + 1 === tierInfo.eligibleTierNumber ? (
                                <span className="badge bg-success">
                                  Qualified
                                </span>
                              ) : (
                                <span className="badge bg-secondary">-</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {error && (
        <ErrorToast
          isOpen={!!error}
          onClose={() => setError("")}
          errMsg={error}
        />
      )}

      {resetMutation.isSuccess && (
        <SuccessToast
          isOpen={resetMutation.isSuccess}
          onClose={() => resetMutation.reset()}
          msg={resetMutation.data?.message || "Tier reset successful"}
        />
      )}
    </div>
  );
};

export default ManageTier;
