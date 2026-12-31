import React, { useEffect, useMemo, useState, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  Button,
  Card,
  CardBody,
  CardHeader,
  Col,
  Row,
  Input,
} from "reactstrap";

import {
  Type,
  Quantity,
  OrderValue,
  Roi,
  Price,
  Amount,
  Extra,
  Overall,
} from "./PositionCol";

import Select from "react-select";
import TableContainer from "../../Components/Common/TableContainer";
import { format } from "date-fns";

import ClosePositionForm from "./ClosePositionForm";
import EditPosition from "./EditPosition";
import DeletePositionModal from "./DeletePositionModal";
import ExitPosition from "./ExitPosition";

import { useQuery } from "@tanstack/react-query";
import { getAllUsers } from "../../services/users";
import { getAllPositions } from "../../services/positions";

const AllPositions = () => {
  const navigate = useNavigate();

  // ----------------------------------
  // Filters
  // ----------------------------------

  const [statusFilter, setStatusFilter] = useState(
    () => sessionStorage.getItem("currentPositionStatusFilter") || "open",
  );

  const [acctFilter, setAcctFilter] = useState(
    () => sessionStorage.getItem("currentPositionAccountFilter") || "all",
  );

  const [userFilter, setUserFilter] = useState(
    () => sessionStorage.getItem("currentPositionUserFilter") || "",
  );

  // ----------------------------------
  // Table query parameters
  // ----------------------------------

  const [queryParams, setQueryParams] = useState({
    page: 1,
    limit: 10,
    sortBy: "createdAt",
    sortOrder: "desc",
    search: "",
  });

  // ----------------------------------
  // Modal states
  // ----------------------------------

  const [selectedAction, setSelectedAction] = useState(null);
  const [rowId, setRowId] = useState("");
  const [rowData, setRowData] = useState(null);

  const [exitPositionModal, setExitPositionModal] = useState(false);
  const [closePositionModal, setClosePositionModal] = useState(false);
  const [editPositionModal, setEditPositionModal] = useState(false);
  const [deletePositionModal, setDeletePositionModal] = useState(false);

  // ----------------------------------
  // Fetch users
  // ----------------------------------

  const { data: usersResponse } = useQuery({
    queryKey: ["users"],
    queryFn: getAllUsers,
  });

  const users = Array.isArray(usersResponse)
    ? usersResponse
    : usersResponse?.data || [];

  const userOptions = useMemo(() => {
    return users.map((user) => ({
      value: user._id,
      label: `${user?.personalInfo?.username || "Unknown User"}${
        user?.contactInfo?.email ? ` - ${user.contactInfo.email}` : ""
      }`,
    }));
  }, [users]);

  // ----------------------------------
  // Fetch positions
  // ----------------------------------

  const {
    data: positionsResponse,
    isPending,
    isFetching,
    error,
  } = useQuery({
    queryKey: ["positions", queryParams, statusFilter, acctFilter, userFilter],

    queryFn: () =>
      getAllPositions({
        ...queryParams,
        status: statusFilter === "all" ? "" : statusFilter,
        walletName: acctFilter === "all" ? "" : acctFilter,
        userId: userFilter,
      }),

    placeholderData: (previousData) => previousData,
  });

  const positions = positionsResponse?.data || [];
  const pagination = positionsResponse?.pagination;

  // console.log(positionsResponse);
  // console.log(positions)

  // ----------------------------------
  // Persist filters
  // ----------------------------------

  useEffect(() => {
    sessionStorage.setItem("currentPositionStatusFilter", statusFilter);

    sessionStorage.setItem("currentPositionAccountFilter", acctFilter);

    sessionStorage.setItem("currentPositionUserFilter", userFilter);
  }, [statusFilter, acctFilter, userFilter]);

  // ----------------------------------
  // Filter handlers
  // ----------------------------------

  const handleStatusChange = (e) => {
    setStatusFilter(e.target.value);

    setQueryParams((prev) => ({
      ...prev,
      page: 1,
    }));
  };

  const handleAccountChange = (e) => {
    setAcctFilter(e.target.value);

    setQueryParams((prev) => ({
      ...prev,
      page: 1,
    }));
  };

  const handleUserChange = (option) => {
    setUserFilter(option?.value || "");

    setQueryParams((prev) => ({
      ...prev,
      page: 1,
    }));
  };

  // ----------------------------------
  // Table handlers
  // ----------------------------------

  const handlePaginationChange = useCallback((page, limit) => {
    setQueryParams((prev) => ({
      ...prev,
      page,
      limit,
    }));
  }, []);

  const handleSortingChange = useCallback((sortBy, sortOrder) => {
    setQueryParams((prev) => ({
      ...prev,
      page: 1,
      sortBy,
      sortOrder,
    }));
  }, []);

  const handleSearchChange = useCallback((search) => {
    setQueryParams((prev) => ({
      ...prev,
      page: 1,
      search,
    }));
  }, []);

  const handleClearFilters = () => {
    setStatusFilter("all");
    setAcctFilter("all");
    setUserFilter("");

    setQueryParams({
      page: 1,
      limit: 10,
      sortBy: "createdAt",
      sortOrder: "desc",
      search: "",
    });
  };

  // ----------------------------------
  // Row actions
  // ----------------------------------

  const handleAction = (e, id, data) => {
    e.preventDefault();

    const actionValue = e.target.value;

    if (!actionValue) return;

    setRowId(id);
    setRowData(data);
    setSelectedAction(actionValue);

    if (actionValue === "close") {
      setClosePositionModal(true);
    } else if (actionValue === "edit") {
      setEditPositionModal(true);
    } else if (actionValue === "delete") {
      setDeletePositionModal(true);
    } else if (actionValue === "exit") {
      setExitPositionModal(true);
    }

    e.target.value = "";
  };

  const handleClose = () => {
    setSelectedAction(null);
    setRowId("");
    setRowData(null);

    setClosePositionModal(false);
    setEditPositionModal(false);
    setDeletePositionModal(false);
    setExitPositionModal(false);
  };

  // ----------------------------------
  // Table columns
  // ----------------------------------

  const columns = useMemo(
    () => [
      {
        header: "Date",
        accessorKey: "createdAt",
        enableColumnFilter: false,
        cell: (cell) => {
          const date = cell.getValue();

          return date ? format(new Date(date), "MMM dd, yyyy") : "-";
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
              <img
                src={cell.row.original.asset?.img}
                alt=""
                className="avatar-xxs"
              />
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
        accessorKey: "amountInvested",
        enableColumnFilter: false,
        cell: (cell) => <Amount {...cell} />,
      },

      {
        header: "Quantity",
        accessorKey: "quantity",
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
        accessorKey: "wallet.name",
        enableColumnFilter: false,
        cell: (cell) => <Price {...cell} />,
      },

      {
        header: "Orders",
        accessorKey: "tradeIds",
        enableColumnFilter: false,
        cell: (cell) => {
          const orderCount = cell.row.original.tradeIds?.length || 0;

          return (
            <span>
              <b>{orderCount}</b> {orderCount === 1 ? "Order" : "Orders"}
            </span>
          );
        },
      },

      {
        header: "P&L",
        accessorKey: "performance.totalReturn",
        enableColumnFilter: false,
        cell: (cell) => {
          const totalReturn = cell.row.original.performance?.totalReturn || 0;

          return <Overall total={totalReturn} />;
        },
      },

      {
        header: "Total Return",
        accessorKey: "performance.todayStartValue",
        enableColumnFilter: false,
        cell: (cell) => {
          const totalReturn = cell.row.original.performance?.totalReturn || 0;

          const extra = cell.row.original.performance?.extra || 0;

          return <Roi total={totalReturn} extra={extra} />;
        },
      },

      {
        header: "Extra Profit",
        accessorKey: "performance.extra",
        enableColumnFilter: false,
        cell: (cell) => <Extra {...cell} />,
      },

      {
        header: "Action",
        accessorKey: "_id",
        enableColumnFilter: false,
        cell: (cell) => {
          const id = cell.getValue();
          const data = cell.row.original;

          return (
            <div>
              <select
                name="action"
                defaultValue=""
                onChange={(e) => handleAction(e, id, data)}
              >
                <option value="">Select Option</option>
                <option value="edit">Edit</option>
                <option value="close">Close Partial</option>
                <option value="exit">Close Full</option>
                <option value="delete">Delete</option>
              </select>
            </div>
          );
        },
      },
    ],
    [navigate],
  );

  // ----------------------------------
  // Render
  // ----------------------------------

  return (
    <React.Fragment>
      <Col lg={12}>
        <Card>
          <CardHeader className="d-flex align-items-center border-0">
            <h5 className="card-title mb-0 flex-grow-1">All Positions</h5>
          </CardHeader>

          <CardBody>
            <Row className="g-3 align-items-center pb-4">
              <Col lg={4} md={12}>
                <Select
                  options={userOptions}
                  isClearable
                  isSearchable
                  placeholder="Search user..."
                  value={
                    userOptions.find((option) => option.value === userFilter) ||
                    null
                  }
                  onChange={handleUserChange}
                />
              </Col>

              <Col lg={3} md={4}>
                <Input
                  type="select"
                  value={statusFilter}
                  onChange={handleStatusChange}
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
                  onChange={handleAccountChange}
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
                  onClick={handleClearFilters}
                >
                  Clear Filters
                </Button>
              </Col>
            </Row>

            {error && (
              <div className="alert alert-danger">
                {error.message || "Failed to fetch positions."}
              </div>
            )}

            <TableContainer
              columns={columns}
              data={positions}
              isGlobalFilter={false}
              isAddUserList={false}
              customPageSize={queryParams.limit}
              className="custom-header-css"
              divClass="table-responsive table-card mb-1"
              tableClass="align-middle table-nowrap"
              theadClass="table-light text-muted"
              isCryptoOrdersFilter={true}
              SearchPlaceholder="Search Positions..."
              manualPagination
              totalItems={pagination?.totalItems || 0}
              onServerPaginationChange={handlePaginationChange}
              onServerSortingChange={handleSortingChange}
              onServerSearchChange={handleSearchChange}
            />

            {isFetching && !isPending && (
              <div className="text-muted small mt-2">Updating positions...</div>
            )}
          </CardBody>
        </Card>
      </Col>

      {closePositionModal && rowData && (
        <ClosePositionForm
          isOpen={closePositionModal}
          rowData={rowData}
          handleClose={handleClose}
        />
      )}

      {editPositionModal && rowData && (
        <EditPosition
          rowData={rowData}
          isOpen={editPositionModal}
          handleClose={handleClose}
        />
      )}

      {deletePositionModal && (
        <DeletePositionModal
          positionId={rowId}
          isOpen={deletePositionModal}
          handleToggle={handleClose}
        />
      )}

      {exitPositionModal && (
        <ExitPosition
          positionId={rowId}
          isOpen={exitPositionModal}
          handleToggle={handleClose}
        />
      )}
    </React.Fragment>
  );
};

export default AllPositions;
