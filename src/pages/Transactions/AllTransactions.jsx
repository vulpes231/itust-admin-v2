import React, { useCallback, useEffect, useMemo, useState } from "react";

import { Link, useNavigate } from "react-router-dom";

import {
  Card,
  CardBody,
  CardHeader,
  Col,
  Input,
  Button,
  Row,
} from "reactstrap";

import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { upperCase } from "lodash";

import { Type, Account, Email, Price, Status } from "./TransactionCol";

import TableContainer from "../../Components/Common/TableContainer";

import TransactionModal from "./TransactionModal";
import CreateTransaction from "./CreateTransaction";
import DeleteTransaction from "./DeleteTransaction";
import UpdateStatus from "./UpdateStatus";

import { getAllTransactions } from "../../services/transactions";
import { getAccessToken } from "../../helpers/api_helper";

const AllTransactions = () => {
  const navigate = useNavigate();
  const token = getAccessToken();

  // Persisted filters
  const [currentTab, setCurrentTab] = useState(
    () => sessionStorage.getItem("currentTransactionTab") || "all",
  );

  const [statusFilter, setStatusFilter] = useState(
    () => sessionStorage.getItem("currentTransactionStatusFilter") || "all",
  );

  const [acctFilter, setAcctFilter] = useState(
    () => sessionStorage.getItem("currentTransactionAccountFilter") || "all",
  );

  const [searchUser, setSearchUser] = useState("");

  // Server-side pagination and sorting
  const [queryParams, setQueryParams] = useState({
    page: 1,
    limit: 50,
    sortBy: "createdAt",
    sortOrder: "desc",
  });

  // Modal state
  const [action, setAction] = useState("");
  const [rowId, setRowId] = useState("");
  const [rowData, setRowData] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [createTransactionModal, setCreateTransactionModal] = useState(false);

  // Persist filters
  useEffect(() => {
    sessionStorage.setItem("currentTransactionTab", currentTab);
    sessionStorage.setItem("currentTransactionStatusFilter", statusFilter);
    sessionStorage.setItem("currentTransactionAccountFilter", acctFilter);
  }, [currentTab, statusFilter, acctFilter]);

  // Fetch transactions from the backend
  const {
    data: transactionsResponse,
    isPending,
    isFetching,
    error,
  } = useQuery({
    queryKey: [
      "transactions",
      queryParams,
      currentTab,
      statusFilter,
      acctFilter,
      searchUser,
    ],
    queryFn: () =>
      getAllTransactions({
        ...queryParams,
        type: currentTab === "all" ? "" : currentTab,
        status: statusFilter === "all" ? "" : statusFilter,
        account: acctFilter === "all" ? "" : acctFilter,
        search: searchUser.trim(),
      }),
    enabled: !!token,
    placeholderData: (previousData) => previousData,
  });

  // console.log(transactionsResponse);

  const transactions = transactionsResponse?.data || [];
  const pagination = transactionsResponse?.pagination;

  // Server-side table callbacks
  const handlePaginationChange = useCallback(({ page, limit }) => {
    setQueryParams((prev) => {
      if (prev.page === page && prev.limit === limit) {
        return prev;
      }

      return {
        ...prev,
        page,
        limit,
      };
    });
  }, []);

  const handleSortingChange = useCallback(({ sortBy, sortOrder }) => {
    setQueryParams((prev) => {
      if (
        prev.sortBy === sortBy &&
        prev.sortOrder === sortOrder &&
        prev.page === 1
      ) {
        return prev;
      }

      return {
        ...prev,
        page: 1,
        sortBy,
        sortOrder,
      };
    });
  }, []);

  const handleSearchChange = useCallback((search) => {
    setSearchUser(search);
    setQueryParams((prev) => ({
      ...prev,
      page: 1,
    }));
  }, []);

  // Filter handlers
  const handleTabChange = (tab) => {
    setCurrentTab(tab);
    setQueryParams((prev) => ({
      ...prev,
      page: 1,
    }));
  };

  const handleStatusChange = (value) => {
    setStatusFilter(value);
    setQueryParams((prev) => ({
      ...prev,
      page: 1,
    }));
  };

  const handleAccountChange = (value) => {
    setAcctFilter(value);
    setQueryParams((prev) => ({
      ...prev,
      page: 1,
    }));
  };

  const handleClearFilters = () => {
    setCurrentTab("all");
    setStatusFilter("all");
    setAcctFilter("all");
    setSearchUser("");

    setQueryParams((prev) => ({
      ...prev,
      page: 1,
    }));
  };

  // Modal handlers
  const openCreateTransactionModal = () => {
    setCreateTransactionModal(true);
  };

  const closeCreateTransactionModal = () => {
    setCreateTransactionModal(false);
  };

  const handleAction = useCallback((e, id, transaction) => {
    const selectedAction = e.target.value;

    if (!selectedAction) return;

    setRowId(id);
    setRowData(transaction);
    setAction(selectedAction);

    // Delete and status update have their own modals
    setShowModal(selectedAction !== "delete" && selectedAction !== "set");
  }, []);

  const handleCloseModal = () => {
    setAction("");
    setRowId("");
    setRowData("");
    setShowModal(false);
  };

  const handleCloseDelete = () => {
    setRowId("");
    setRowData("");
    setAction("");
  };

  const handleCloseStatus = () => {
    setAction("");
    setRowId("");
    setRowData("");
  };

  // Table columns
  const columns = useMemo(
    () => [
      {
        header: "Date",
        accessorKey: "createdAt",
        enableColumnFilter: false,
        cell: (cell) => {
          const value = cell.getValue();

          return (
            <>
              {value && !Number.isNaN(new Date(value).getTime())
                ? format(new Date(value), "MMM dd, yyyy")
                : "-"}
            </>
          );
        },
      },
      {
        header: "Name",
        accessorKey: "fullname",
        enableColumnFilter: false,
        cell: (cell) => {
          const userId = cell.row.original.userId;

          return (
            <div className="d-flex align-items-center">
              <Link
                to="#"
                onClick={(e) => {
                  e.preventDefault();
                  if (userId) navigate(`/edituser/${userId}`);
                }}
                className="currency_name flex-grow-1 ms-2 text-capitalize"
              >
                {cell.getValue() || "-"}
              </Link>
            </div>
          );
        },
      },
      {
        header: "Type",
        accessorKey: "type",
        enableColumnFilter: false,
        cell: (cell) => <Type {...cell} />,
      },
      {
        header: "Method",
        accessorKey: "method.mode",
        enableColumnFilter: false,
        cell: (cell) => (
          <div className="d-flex align-items-center">
            <span className="currency_name flex-grow-1 ms-2">
              {cell.getValue() ? upperCase(cell.getValue()) : "-"}
            </span>
          </div>
        ),
      },
      {
        header: "Account",
        accessorKey: "account",
        enableColumnFilter: false,
        cell: (cell) => <Account {...cell} />,
      },
      {
        header: "Email",
        accessorKey: "email",
        enableColumnFilter: false,
        cell: (cell) => <Email {...cell} />,
      },
      {
        header: "Amount",
        accessorKey: "amount",
        enableColumnFilter: false,
        cell: (cell) => <Price {...cell} />,
      },
      {
        header: "Status",
        accessorKey: "status",
        enableColumnFilter: false,
        cell: (cell) => <Status {...cell} />,
      },
      {
        header: "Action",
        accessorKey: "_id",
        enableColumnFilter: false,
        cell: (cell) => {
          const status = cell.row.original.status;
          const data = cell.row.original;

          return (
            <div>
              <select
                name="action"
                className="form-select"
                defaultValue=""
                onChange={(e) => handleAction(e, cell.getValue(), data)}
              >
                <option value="">Select Option</option>

                {status !== "processed" && (
                  <>
                    <option value="approve">Approve</option>
                    <option value="reject">Reject</option>
                    <option value="set">Update Status</option>
                  </>
                )}

                <option value="edit">Edit</option>
                <option value="view">View</option>
                <option value="delete">Delete</option>
              </select>
            </div>
          );
        },
      },
    ],
    [navigate, handleAction],
  );

  const showButton = ["deposit", "withdraw", "transfer"].includes(currentTab);

  return (
    <React.Fragment>
      <Col lg={12}>
        <Card>
          <CardHeader className="d-flex align-items-center border-0">
            <h5 className="card-title mb-0 flex-grow-1 text-capitalize">
              {currentTab} Transactions
            </h5>

            <div className="flex-shrink-0">
              <div className="hstack gap-2">
                {showButton && (
                  <button
                    className="btn btn-secondary text-capitalize"
                    type="button"
                    onClick={openCreateTransactionModal}
                  >
                    Create {currentTab}
                  </button>
                )}
              </div>
            </div>
          </CardHeader>

          <CardBody>
            {/* Transaction type tabs */}
            <div className="d-flex flex-wrap gap-2 mb-4">
              {["all", "deposit", "withdraw", "transfer", "savings"].map(
                (tab) => (
                  <Button
                    key={tab}
                    onClick={() => handleTabChange(tab)}
                    className={`text-capitalize p-2 ${
                      currentTab === tab
                        ? "text-white bg-secondary"
                        : "bg-light text-muted"
                    }`}
                    style={{ width: "90px" }}
                  >
                    {tab === "all" ? "All" : tab}
                  </Button>
                ),
              )}
            </div>

            {/* Filters */}
            <Row className="g-3 align-items-center pb-4">
              <Col lg={4} md={12}>
                <Input
                  type="text"
                  placeholder="Search by name, email..."
                  value={searchUser}
                  onChange={(e) => handleSearchChange(e.target.value)}
                />
              </Col>

              <Col lg={3} md={4}>
                <Input
                  type="select"
                  value={statusFilter}
                  onChange={(e) => handleStatusChange(e.target.value)}
                >
                  <option value="all">All Status</option>
                  <option value="pending">Pending</option>
                  <option value="processed">Processed</option>
                  <option value="cancelled">Cancelled</option>
                </Input>
              </Col>

              <Col lg={3} md={4}>
                <Input
                  type="select"
                  value={acctFilter}
                  onChange={(e) => handleAccountChange(e.target.value)}
                >
                  <option value="all">All Accounts</option>
                  <option value="cash">Cash</option>
                  <option value="ira">Traditional IRA</option>
                  <option value="auto">Automated Investing</option>
                  <option value="brokerage">Brokerage</option>
                  <option value="hsa">Health Savings</option>
                </Input>
              </Col>

              <Col lg={2} md={4}>
                <Button
                  color="secondary"
                  className="w-100"
                  onClick={handleClearFilters}
                >
                  Clear Filters
                </Button>
              </Col>
            </Row>

            {error && (
              <div className="alert alert-danger">
                {error.message || "Unable to fetch transactions."}
              </div>
            )}

            {isFetching && !isPending && (
              <div className="text-muted small mb-2">
                Updating transactions...
              </div>
            )}

            <TableContainer
              columns={columns}
              data={transactions}
              isGlobalFilter={false}
              isAddUserList={false}
              customPageSize={queryParams.limit}
              className="custom-header-css"
              divClass="table-responsive table-card mb-1"
              tableClass="align-middle table-nowrap"
              theadClass="table-light text-muted"
              isCryptoOrdersFilter={true}
              SearchPlaceholder="Search Transactions..."
              manualPagination
              totalItems={pagination?.totalItem || 0}
              onServerPaginationChange={handlePaginationChange}
              onServerSortingChange={handleSortingChange}
              onServerSearchChange={handleSearchChange}
            />
          </CardBody>
        </Card>
      </Col>

      {/* Edit, view, approve and reject */}
      {action && action !== "delete" && action !== "set" && showModal && (
        <TransactionModal
          dataId={rowId}
          data={rowData}
          action={action}
          isOpen={showModal}
          onClose={handleCloseModal}
        />
      )}

      {/* Create transaction */}
      {createTransactionModal && (
        <CreateTransaction
          isOpen={createTransactionModal}
          onClose={closeCreateTransactionModal}
          currentTab={currentTab}
        />
      )}

      {/* Delete transaction */}
      {action === "delete" && (
        <DeleteTransaction
          isOpen={true}
          handleToggle={handleCloseDelete}
          transactionId={rowId}
          trnx={rowData}
        />
      )}

      {/* Update transaction status */}
      {action === "set" && (
        <UpdateStatus isOpen={true} trx={rowData} toggle={handleCloseStatus} />
      )}
    </React.Fragment>
  );
};

export default AllTransactions;
