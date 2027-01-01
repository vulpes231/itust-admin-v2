import React, { useEffect, useMemo, useState, useCallback } from "react";

import { Link, useNavigate } from "react-router-dom";
import AsyncSelect from "react-select/async";

import {
  Button,
  Card,
  CardBody,
  CardHeader,
  Col,
  Input,
  Row,
} from "reactstrap";

import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import numeral from "numeral";

import { Type, Quantity, OrderValue, Amount } from "./TradeCol";
import TableContainer from "../../Components/Common/TableContainer";

import CreateTrade from "./CreateTrade";
import TradeModal from "./TradeModal";
import DeleteTradeModal from "./DeleteTradeModal";

import { getAllUsers } from "../../services/users";
import { getAllTrades } from "../../services/trades";
import { getAccessToken } from "../../helpers/api_helper";

const AllTrades = () => {
  const navigate = useNavigate();
  const token = getAccessToken();

  // User filter state
  const [userFilter, setUserFilter] = useState(
    () => sessionStorage.getItem("currentUserFilter") || "",
  );

  const [selectedUserOption, setSelectedUserOption] = useState(null);

  // Persisted filters
  const [statusFilter, setStatusFilter] = useState(
    () => sessionStorage.getItem("currentTradeStatusFilter") || "open",
  );

  const [acctFilter, setAcctFilter] = useState(
    () => sessionStorage.getItem("currentTradeAccountFilter") || "all",
  );

  // Server-side table query parameters
  const [queryParams, setQueryParams] = useState({
    page: 1,
    limit: 50,
    sortBy: "createdAt",
    sortOrder: "desc",
    search: "",
  });

  // Modal state
  const [action, setAction] = useState("");
  const [rowId, setRowId] = useState("");
  const [rowData, setRowData] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [createTradeModal, setCreateTradeModal] = useState(false);

  // Server-side user search
  const loadUserOptions = useCallback(
    async (search) => {
      if (!token) return [];

      try {
        const response = await getAllUsers({
          page: 1,
          limit: 20,
          search: search.trim(),
        });

        const users = response?.data || [];

        return users.map((user) => ({
          value: user._id,
          label: `${user?.personalInfo?.username || "Unknown User"}${
            user?.contactInfo?.email ? ` - ${user.contactInfo.email}` : ""
          }`,
        }));
      } catch (error) {
        console.error("Failed to search users:", error);
        return [];
      }
    },
    [token],
  );
  // Persist filters
  useEffect(() => {
    sessionStorage.setItem("currentTradeStatusFilter", statusFilter);
    sessionStorage.setItem("currentTradeAccountFilter", acctFilter);
    sessionStorage.setItem("currentUserFilter", userFilter);
  }, [statusFilter, acctFilter, userFilter]);

  // Fetch paginated trades
  const {
    data: tradesResponse,
    isPending,
    isFetching,
    error,
  } = useQuery({
    queryKey: ["trades", queryParams, statusFilter, acctFilter, userFilter],
    queryFn: () =>
      getAllTrades({
        ...queryParams,
        status: statusFilter === "all" ? "" : statusFilter,
        walletName: acctFilter === "all" ? "" : acctFilter,
        userId: userFilter,
      }),
    enabled: !!token,
    placeholderData: (previousData) => previousData,
  });

  const trades = tradesResponse?.data || [];
  const pagination = tradesResponse?.pagination;

  // Table callbacks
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
    setQueryParams((prev) => {
      if (prev.search === search && prev.page === 1) {
        return prev;
      }

      return {
        ...prev,
        page: 1,
        search,
      };
    });
  }, []);

  // Filter handlers
  const handleStatusChange = (value) => {
    setStatusFilter(value);
    setQueryParams((prev) => ({ ...prev, page: 1 }));
  };

  const handleAccountChange = (value) => {
    setAcctFilter(value);
    setQueryParams((prev) => ({ ...prev, page: 1 }));
  };

  const handleUserChange = (option) => {
    setSelectedUserOption(option);
    setUserFilter(option?.value || "");

    setQueryParams((prev) => ({
      ...prev,
      page: 1,
    }));
  };

  // Modal handlers
  const openCreateTradeModal = () => {
    setCreateTradeModal(true);
  };

  const closeCreateTradeModal = () => {
    setCreateTradeModal(false);
  };

  const handleAction = (e, id, data) => {
    const selectedAction = e.target.value;

    if (!selectedAction) return;

    setRowId(id);
    setRowData(data);
    setAction(selectedAction);
    setShowModal(selectedAction === "edit");
  };

  const handleClose = () => {
    setAction("");
    setRowId("");
    setRowData("");
    setShowModal(false);
  };

  const handleCloseTrade = () => {
    setAction("");
    setRowId("");
    setRowData("");
    closeCreateTradeModal();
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

          return <>{value ? format(new Date(value), "MMM dd, yyyy") : "-"}</>;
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
                  navigate(`/edituser/${userId}`);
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
        header: "Asset",
        accessorKey: "asset.symbol",
        enableColumnFilter: false,
        cell: (cell) => (
          <div className="d-flex align-items-center">
            <div className="flex-shrink-0">
              {cell.row.original?.asset?.img && (
                <img
                  src={cell.row.original.asset.img}
                  alt=""
                  className="avatar-xxs"
                />
              )}
            </div>

            <Link to="#" className="currency_name flex-grow-1 ms-2">
              {cell.getValue() || "-"}
            </Link>
          </div>
        ),
      },
      {
        header: "Type",
        accessorKey: "orderType",
        enableColumnFilter: false,
        cell: (cell) => <Type {...cell} />,
      },
      {
        header: "Cost",
        accessorKey: "execution.amount",
        enableColumnFilter: false,
        cell: (cell) => <Amount {...cell} />,
      },
      {
        header: "Quantity",
        accessorKey: "execution.quantity",
        enableColumnFilter: false,
        cell: (cell) => <Quantity {...cell} />,
      },
      {
        header: "Current Value",
        accessorKey: "performance.currentValue",
        enableColumnFilter: false,
        cell: (cell) => <OrderValue {...cell} />,
      },
      {
        header: "Account",
        accessorKey: "wallet.slug",
        enableColumnFilter: false,
        cell: (cell) => (
          <div className="text-capitalize">{cell.getValue() || "-"}</div>
        ),
      },
      {
        header: "Plan",
        accessorKey: "plan.name",
        enableColumnFilter: false,
        cell: ({ row }) => (
          <div className="text-capitalize">
            {row.original?.plan?.name || "-"}
          </div>
        ),
      },
      {
        header: "P&L",
        accessorKey: "performance.totalReturn",
        enableColumnFilter: false,
        cell: (cell) => {
          const extra = Number(cell.row.original.extra) || 0;
          const totalReturn = Number(cell.getValue()) || 0;
          const val = totalReturn - extra;

          return (
            <div className={val > 0 ? "text-success" : "text-danger"}>
              {numeral(val).format("$0,0.00")}
            </div>
          );
        },
      },
      {
        header: "Total Return",
        accessorKey: "performance.totalReturnPercent",
        enableColumnFilter: false,
        cell: (cell) => {
          const totalReturn = Number(cell.getValue()) || 0;

          return (
            <div className={totalReturn > 0 ? "text-success" : "text-danger"}>
              {numeral(totalReturn).format("$0,0.00")}
            </div>
          );
        },
      },
      {
        header: "Leverage",
        accessorKey: "execution.leverage",
        enableColumnFilter: false,
        cell: (cell) => (
          <div>{cell.getValue() ? `${cell.getValue()}X` : "-"}</div>
        ),
      },
      {
        header: "Extra",
        accessorKey: "extra",
        enableColumnFilter: false,
        cell: (cell) => {
          const extra = Number(cell.getValue()) || 0;

          return <div>{numeral(extra).format("$0,0.00")}</div>;
        },
      },
      {
        header: "Action",
        accessorKey: "_id",
        enableColumnFilter: false,
        cell: (cell) => {
          const id = cell.getValue();
          const rowData = cell.row.original;

          return (
            <div>
              <select
                name="action"
                className="form-select"
                defaultValue=""
                onChange={(e) => handleAction(e, id, rowData)}
              >
                <option value="">Select Option</option>
                <option value="edit">Edit</option>
                <option value="delete">Delete</option>
                <option value="close">Close</option>
              </select>
            </div>
          );
        },
      },
    ],
    [navigate],
  );

  return (
    <React.Fragment>
      <Col lg={12}>
        <Card>
          <CardHeader className="d-flex align-items-center border-0">
            <h5 className="card-title mb-0 flex-grow-1">All Trades</h5>

            <div className="flex-shrink-0">
              <div className="flax-shrink-0 hstack gap-2">
                <button
                  type="button"
                  onClick={openCreateTradeModal}
                  className="btn btn-secondary"
                >
                  Create Trade
                </button>
              </div>
            </div>
          </CardHeader>

          <CardBody>
            <Row className="g-3 align-items-center pb-4">
              <Col lg={4} md={12}>
                <AsyncSelect
                  cacheOptions
                  defaultOptions
                  isClearable
                  isSearchable
                  placeholder="Search user..."
                  loadingMessage={() => "Searching users..."}
                  noOptionsMessage={() => "No users found"}
                  loadOptions={loadUserOptions}
                  value={selectedUserOption}
                  onChange={handleUserChange}
                />
              </Col>

              <Col lg={3} md={4}>
                <Input
                  type="select"
                  value={statusFilter}
                  onChange={(e) => handleStatusChange(e.target.value)}
                >
                  <option value="all">All Status</option>
                  <option value="open">Open</option>
                  <option value="closed">Closed</option>
                </Input>
              </Col>

              <Col lg={3} md={4}>
                <Input
                  type="select"
                  value={acctFilter}
                  onChange={(e) => handleAccountChange(e.target.value)}
                >
                  <option value="all">All Accounts</option>
                  <option value="cash account">Cash</option>
                  <option value="traditional ira">Traditional IRA</option>
                  <option value="automated investing">
                    Automated Investing
                  </option>
                  <option value="individual brokerage">Brokerage</option>
                  <option value="hsa">Health Savings</option>
                </Input>
              </Col>

              <Col lg={2} md={4}>
                <Button
                  color="secondary"
                  className="w-100"
                  onClick={() => {
                    setStatusFilter("all");
                    setAcctFilter("all");
                    setUserFilter("");
                    setSelectedUserOption(null);

                    setQueryParams((prev) => ({
                      ...prev,
                      page: 1,
                      search: "",
                    }));
                  }}
                >
                  Clear Filters
                </Button>
              </Col>
            </Row>

            {error && (
              <div className="alert alert-danger">
                {error.message || "Unable to fetch trades."}
              </div>
            )}

            {isFetching && !isPending && (
              <div className="text-muted small mb-2">Updating trades...</div>
            )}

            <TableContainer
              columns={columns}
              data={trades}
              isGlobalFilter={false}
              isAddUserList={false}
              customPageSize={queryParams.limit}
              className="custom-header-css"
              divClass="table-responsive table-card mb-1"
              tableClass="align-middle table-nowrap"
              theadClass="table-light text-muted"
              isCryptoOrdersFilter={true}
              SearchPlaceholder="Search Trades..."
              manualPagination
              totalItems={pagination?.totalItems || 0}
              onServerPaginationChange={handlePaginationChange}
              onServerSortingChange={handleSortingChange}
              onServerSearchChange={handleSearchChange}
            />
          </CardBody>
        </Card>
      </Col>

      {/* Edit trade */}
      {action === "edit" && showModal && (
        <TradeModal
          dataId={rowId}
          action={action}
          isOpen={showModal}
          onClose={handleClose}
          rowData={rowData}
        />
      )}

      {/* Delete trade */}
      {action === "delete" && (
        <DeleteTradeModal
          tradeId={rowId}
          isOpen={action === "delete"}
          onClose={handleClose}
        />
      )}

      {/* Create trade */}
      {createTradeModal && (
        <CreateTrade
          isOpen={createTradeModal}
          onClose={closeCreateTradeModal}
        />
      )}

      {/* Close trade */}
      {action === "close" && (
        <CreateTrade
          orderData={rowData}
          isOpen={action === "close"}
          action={action}
          onClose={handleCloseTrade}
        />
      )}
    </React.Fragment>
  );
};

export default AllTrades;
