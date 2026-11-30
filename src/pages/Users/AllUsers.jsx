import React, { useCallback, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Card, CardBody, CardHeader, Col } from "reactstrap";

import { Email, Status, Experience, Kyc, Phone, Nationality } from "./UserCol";

import TableContainer from "../../Components/Common/TableContainer";

import { format } from "date-fns";
import { capitalize } from "lodash";

import BanUserModal from "./BanUserModal";
import DeleteUser from "./DeleteUser";
import { getAllUsers } from "../../services/users";

const AllUsers = () => {
  const navigate = useNavigate();

  const [action, setAction] = useState("");
  const [rowId, setRowId] = useState("");
  const [banModal, setBanModal] = useState(false);
  const [deleteUserModal, setDeleteUserModal] = useState(false);
  const [data, setData] = useState("");

  const [queryParams, setQueryParams] = useState({
    page: 1,
    limit: 50,
    sortBy: "createdAt",
    sortOrder: "desc",
    search: "",
  });

  const {
    data: usersResponse,
    isPending,
    isFetching,
    error,
  } = useQuery({
    queryKey: ["users", queryParams],
    queryFn: () => getAllUsers(queryParams),
    placeholderData: (previousData) => previousData,
  });

  const userList = usersResponse?.data || [];
  const pagination = usersResponse?.pagination;

  const handlePaginationChange = useCallback(({ page, limit }) => {
    setQueryParams((prev) => ({
      ...prev,
      page,
      limit,
    }));
  }, []);

  const handleSortingChange = useCallback(({ sortBy, sortOrder }) => {
    setQueryParams((prev) => ({
      ...prev,
      page: 1,
      sortBy,
      sortOrder,
    }));
  }, []);

  // Handle search
  const handleSearchChange = useCallback((search) => {
    setQueryParams((prev) => ({
      ...prev,
      page: 1,
      search,
    }));
  }, []);

  // Handle row actions
  const handleAction = (e, id, userData) => {
    const selectedAction = e.target.value;

    setRowId(id);
    setAction(selectedAction);
    setData(userData);

    if (selectedAction === "edit") {
      navigate(`edituser/${id}`);
    } else if (selectedAction === "ban") {
      setBanModal(true);
    } else if (selectedAction === "delete") {
      setDeleteUserModal(true);
    }

    // Reset select after action
    e.target.value = "";
  };

  // Table columns
  const columns = useMemo(
    () => [
      {
        header: "Date",
        accessorKey: "createdAt",
        enableColumnFilter: false,
        cell: (cell) => (
          <>
            {cell.getValue()
              ? format(new Date(cell.getValue()), "MMM dd, yyyy")
              : "-"}
          </>
        ),
      },
      {
        header: "Name",
        accessorKey: "personalInfo.username",
        enableColumnFilter: false,
        cell: (cell) => {
          const userId = cell.row.original._id;

          return (
            <div className="d-flex align-items-center">
              <Link
                onClick={(e) => {
                  e.preventDefault();
                  navigate(`/edituser/${userId}`);
                }}
                className="currency_name flex-grow-1 ms-2"
              >
                {capitalize(cell.getValue() || "")}
              </Link>
            </div>
          );
        },
      },
      {
        header: "Experience",
        accessorKey: "investmentInfo.experience",
        enableColumnFilter: false,
        cell: (cell) => <Experience {...cell} />,
      },
      {
        header: "KYC",
        accessorKey: "identityVerification.kycStatus",
        enableColumnFilter: false,
        cell: (cell) => <Kyc {...cell} />,
      },
      {
        header: "Email",
        accessorKey: "contactInfo.email",
        enableColumnFilter: false,
        cell: (cell) => <Email {...cell} />,
      },
      {
        header: "Phone",
        accessorKey: "contactInfo.phone",
        enableColumnFilter: false,
        cell: (cell) => <Phone {...cell} />,
      },
      {
        header: "Nationality",
        accessorKey: "personalInfo.nationality.name",
        enableColumnFilter: false,
        cell: (cell) => <Nationality {...cell} />,
      },
      {
        header: "Status",
        accessorKey: "accountStatus.status",
        enableColumnFilter: false,
        cell: (cell) => <Status {...cell} />,
      },
      {
        header: "Action",
        accessorKey: "_id",
        enableColumnFilter: false,
        enableSorting: false,
        cell: (cell) => {
          const rowData = cell.row.original;

          return (
            <div>
              <select
                name="action"
                defaultValue=""
                onChange={(e) => handleAction(e, cell.getValue(), rowData)}
              >
                <option value="">Select Option</option>
                <option value="edit">View</option>
                <option value="ban">Ban</option>
                <option value="delete">Delete</option>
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
            <h5 className="card-title mb-0 flex-grow-1">All Users</h5>
          </CardHeader>

          <CardBody>
            {error && (
              <div className="alert alert-danger">
                {error.message || "Failed to fetch users."}
              </div>
            )}

            {isPending ? (
              <div className="text-center py-4">
                <div className="spinner-border text-primary" role="status">
                  <span className="visually-hidden">Loading...</span>
                </div>
                <p className="text-muted mt-2 mb-0">Loading users...</p>
              </div>
            ) : (
              <>
                {isFetching && (
                  <div className="text-muted small mb-2">Updating users...</div>
                )}

                <TableContainer
                  columns={columns}
                  data={userList}
                  isGlobalFilter={true}
                  isAddUserList={false}
                  customPageSize={50}
                  className="custom-header-css"
                  divClass="table-responsive table-card mb-1"
                  tableClass="align-middle table-nowrap"
                  theadClass="table-light text-muted"
                  isCryptoOrdersFilter={false}
                  SearchPlaceholder="Search Users..."
                  // Backend pagination
                  manualPagination={true}
                  totalItems={pagination?.totalItems || 0}
                  onServerPaginationChange={handlePaginationChange}
                  onServerSortingChange={handleSortingChange}
                  onServerSearchChange={handleSearchChange}
                />
              </>
            )}
          </CardBody>
        </Card>
      </Col>

      {banModal && (
        <BanUserModal
          dataId={rowId}
          isOpen={banModal}
          onClose={() => setBanModal(false)}
          data={data}
        />
      )}

      {deleteUserModal && (
        <DeleteUser
          dataId={rowId}
          isOpen={deleteUserModal}
          onClose={() => setDeleteUserModal(false)}
          data={data}
        />
      )}
    </React.Fragment>
  );
};

export default AllUsers;
