import React, { Fragment, useEffect, useState } from "react";
import { CardBody, Col, Row, Table } from "reactstrap";
import { Link, useSearchParams } from "react-router-dom";

import {
  useReactTable,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  flexRender,
} from "@tanstack/react-table";

import { rankItem } from "@tanstack/match-sorter-utils";

import {
  ProductsGlobalFilter,
  CustomersGlobalFilter,
  OrderGlobalFilter,
  ContactsGlobalFilter,
  CompaniesGlobalFilter,
  LeadsGlobalFilter,
  CryptoOrdersGlobalFilter,
  InvoiceListGlobalSearch,
  TicketsListGlobalFilter,
  NFTRankingGlobalFilter,
  TaskListGlobalFilter,
} from "../../Components/Common/GlobalSearchFilter";

// Column Filter
const Filter = ({ column }) => {
  const columnFilterValue = column.getFilterValue();

  return (
    <>
      <DebouncedInput
        type="text"
        value={columnFilterValue ?? ""}
        onChange={(value) => column.setFilterValue(value)}
        placeholder="Search..."
        className="w-36 border shadow rounded"
        list={column.id + "list"}
      />

      <div className="h-1" />
    </>
  );
};

// Global Filter
const DebouncedInput = ({
  value: initialValue,
  onChange,
  debounce = 500,
  ...props
}) => {
  const [value, setValue] = useState(initialValue);

  useEffect(() => {
    setValue(initialValue);
  }, [initialValue]);

  useEffect(() => {
    const timeout = setTimeout(() => {
      onChange(value);
    }, debounce);

    return () => clearTimeout(timeout);
  }, [debounce, onChange, value]);

  return (
    <input
      {...props}
      value={value}
      id="search-bar-0"
      className="form-control search"
      onChange={(e) => setValue(e.target.value)}
    />
  );
};

const TableContainer = ({
  columns,
  data = [],
  isGlobalFilter,
  isProductsFilter,
  isContactsFilter,
  isCompaniesFilter,
  isCryptoOrdersFilter,
  isNFTRankingFilter,
  customPageSize,
  tableClass,
  theadClass,
  trClass,
  thClass,
  divClass,
  SearchPlaceholder,

  // Server-side pagination props
  manualPagination = false,
  totalItems = 0,
  onServerPaginationChange,
  onServerSortingChange,
  onServerSearchChange,
}) => {
  const [searchParams, setSearchParams] = useSearchParams();

  const initialPage = Math.max(0, (Number(searchParams.get("page")) || 1) - 1);

  const [columnFilters, setColumnFilters] = useState([]);
  const [globalFilter, setGlobalFilter] = useState("");

  const [sorting, setSorting] = useState([
    {
      id: "createdAt",
      desc: true,
    },
  ]);

  const [pagination, setPagination] = useState({
    pageIndex: initialPage,
    pageSize: customPageSize || 10,
  });

  // Fuzzy filtering
  const fuzzyFilter = (row, columnId, value, addMeta) => {
    const itemRank = rankItem(row.getValue(columnId), value);

    addMeta({
      itemRank,
    });

    return itemRank.passed;
  };

  // Table configuration
  const table = useReactTable({
    columns,
    data,

    autoResetPageIndex: false,

    // Server-side configuration
    manualPagination,
    manualSorting: manualPagination,
    manualFiltering: manualPagination,

    pageCount: manualPagination
      ? Math.ceil(totalItems / pagination.pageSize)
      : undefined,

    filterFns: {
      fuzzy: fuzzyFilter,
    },

    state: {
      pagination,
      columnFilters,
      globalFilter,
      sorting,
    },

    onPaginationChange: setPagination,
    onColumnFiltersChange: setColumnFilters,
    onGlobalFilterChange: setGlobalFilter,
    onSortingChange: setSorting,

    globalFilterFn: fuzzyFilter,

    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  const {
    getHeaderGroups,
    getRowModel,
    getCanPreviousPage,
    getCanNextPage,
    getPageOptions,
    setPageIndex,
    nextPage,
    previousPage,
    getState,
  } = table;

  // Update page size when customPageSize changes
  useEffect(() => {
    if (customPageSize) {
      setPagination((prev) => ({
        ...prev,
        pageSize: customPageSize,
        pageIndex: 0,
      }));
    }
  }, [customPageSize]);

  // Synchronize URL with current page
  useEffect(() => {
    const params = new URLSearchParams(searchParams);

    params.set("page", String(pagination.pageIndex + 1));

    setSearchParams(params, {
      replace: true,
    });
  }, [pagination.pageIndex, setSearchParams]);

  // Notify parent when pagination changes
  useEffect(() => {
    if (!manualPagination) return;

    onServerPaginationChange?.({
      page: pagination.pageIndex + 1,
      limit: pagination.pageSize,
    });
  }, [
    manualPagination,
    pagination.pageIndex,
    pagination.pageSize,
    onServerPaginationChange,
  ]);

  // Notify parent when sorting changes
  useEffect(() => {
    if (!manualPagination) return;

    const currentSort = sorting[0];

    onServerSortingChange?.({
      sortBy: currentSort?.id || "createdAt",
      sortOrder: currentSort?.desc ? "desc" : "asc",
    });
  }, [sorting, manualPagination, onServerSortingChange]);

  // Reset pagination when sorting changes
  useEffect(() => {
    if (!manualPagination) return;

    setPagination((prev) => {
      if (prev.pageIndex === 0) return prev;

      return {
        ...prev,
        pageIndex: 0,
      };
    });
  }, [sorting, manualPagination]);

  // Notify parent when global search changes
  useEffect(() => {
    if (!manualPagination) return;

    onServerSearchChange?.(globalFilter);
  }, [globalFilter, manualPagination, onServerSearchChange]);

  // Reset pagination when searching
  useEffect(() => {
    if (!manualPagination) return;

    setPagination((prev) => {
      if (prev.pageIndex === 0) return prev;

      return {
        ...prev,
        pageIndex: 0,
      };
    });
  }, [globalFilter, manualPagination]);

  const { pageIndex, pageSize } = pagination;

  // Total pages
  const totalPages = manualPagination
    ? Math.ceil(totalItems / pageSize)
    : getPageOptions().length;

  // Pagination display
  const visiblePages = [];

  for (
    let i = Math.max(1, pageIndex - 2);
    i <= Math.min(totalPages - 2, pageIndex + 2);
    i++
  ) {
    visiblePages.push(i);
  }

  // Result count
  const resultCount = manualPagination
    ? totalItems
    : table.getFilteredRowModel().rows.length;

  const showingFrom = resultCount === 0 ? 0 : pageIndex * pageSize + 1;

  const showingTo = manualPagination
    ? Math.min((pageIndex + 1) * pageSize, totalItems)
    : Math.min((pageIndex + 1) * pageSize, resultCount);

  // Handle empty page if data changes
  useEffect(() => {
    if (!manualPagination || totalPages === 0) return;

    if (pageIndex >= totalPages) {
      setPageIndex(totalPages - 1);
    }
  }, [manualPagination, totalPages, pageIndex, setPageIndex]);

  return (
    <Fragment>
      {isGlobalFilter && (
        <Row className="mb-3">
          <CardBody className="border border-dashed border-end-0 border-start-0">
            <form onSubmit={(e) => e.preventDefault()}>
              <Row>
                <Col sm={5}>
                  <div
                    className={
                      isProductsFilter ||
                      isContactsFilter ||
                      isCompaniesFilter ||
                      isNFTRankingFilter
                        ? "search-box me-2 mb-2 d-inline-block"
                        : "search-box me-2 mb-2 d-inline-block col-12"
                    }
                  >
                    <DebouncedInput
                      value={globalFilter ?? ""}
                      onChange={(value) => setGlobalFilter(value)}
                      placeholder={SearchPlaceholder}
                    />

                    <i className="bx bx-search-alt search-icon"></i>
                  </div>
                </Col>

                {isCryptoOrdersFilter && <CryptoOrdersGlobalFilter />}
              </Row>
            </form>
          </CardBody>
        </Row>
      )}

      <div className={divClass}>
        <Table hover className={tableClass}>
          <thead className={theadClass}>
            {getHeaderGroups().map((headerGroup) => (
              <tr className={trClass} key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <th
                    key={header.id}
                    className={thClass}
                    {...{
                      onClick: header.column.getToggleSortingHandler(),
                    }}
                  >
                    {header.isPlaceholder ? null : (
                      <React.Fragment>
                        {flexRender(
                          header.column.columnDef.header,
                          header.getContext(),
                        )}

                        {{
                          asc: " ",
                          desc: " ",
                        }[header.column.getIsSorted()] ?? null}

                        {/* Disable local column filters in server mode */}
                        {!manualPagination && header.column.getCanFilter() ? (
                          <div>
                            <Filter column={header.column} />
                          </div>
                        ) : null}
                      </React.Fragment>
                    )}
                  </th>
                ))}
              </tr>
            ))}
          </thead>

          <tbody>
            {getRowModel().rows.length > 0 ? (
              getRowModel().rows.map((row) => (
                <tr key={row.id}>
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id}>
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext(),
                      )}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={columns.length} className="text-center py-4">
                  No records found.
                </td>
              </tr>
            )}
          </tbody>
        </Table>
      </div>

      <Row className="align-items-center mt-2 g-3 text-center text-sm-start">
        <div className="col-sm">
          <div className="text-muted d-flex align-items-center gap-1">
            <span>Showing</span>
            {showingFrom} - {showingTo}
            <span>of</span>
            {resultCount}
            <span>results</span>
          </div>
        </div>

        <div className="col-sm-auto">
          <ul className="pagination pagination-separated pagination-md justify-content-center justify-content-sm-start mb-0">
            {/* Previous */}
            <li
              className={
                !getCanPreviousPage() ? "page-item disabled" : "page-item"
              }
            >
              <Link
                to="#"
                className="page-link"
                onClick={(e) => {
                  e.preventDefault();
                  previousPage();
                }}
              >
                Previous
              </Link>
            </li>

            {/* First page */}
            {totalPages > 0 && (
              <li className="page-item">
                <Link
                  to="#"
                  className={pageIndex === 0 ? "page-link active" : "page-link"}
                  onClick={(e) => {
                    e.preventDefault();
                    setPageIndex(0);
                  }}
                >
                  1
                </Link>
              </li>
            )}

            {/* Left ellipsis */}
            {pageIndex > 3 && (
              <li className="page-item disabled">
                <span className="page-link">...</span>
              </li>
            )}

            {/* Visible middle pages */}
            {visiblePages.map((page) => (
              <li className="page-item" key={page}>
                <Link
                  to="#"
                  className={
                    pageIndex === page ? "page-link active" : "page-link"
                  }
                  onClick={(e) => {
                    e.preventDefault();
                    setPageIndex(page);
                  }}
                >
                  {page + 1}
                </Link>
              </li>
            ))}

            {/* Right ellipsis */}
            {pageIndex < totalPages - 4 && (
              <li className="page-item disabled">
                <span className="page-link">...</span>
              </li>
            )}

            {/* Last page */}
            {totalPages > 1 && (
              <li className="page-item">
                <Link
                  to="#"
                  className={
                    pageIndex === totalPages - 1
                      ? "page-link active"
                      : "page-link"
                  }
                  onClick={(e) => {
                    e.preventDefault();
                    setPageIndex(totalPages - 1);
                  }}
                >
                  {totalPages}
                </Link>
              </li>
            )}

            {/* Next */}
            <li
              className={!getCanNextPage() ? "page-item disabled" : "page-item"}
            >
              <Link
                to="#"
                className="page-link"
                onClick={(e) => {
                  e.preventDefault();
                  nextPage();
                }}
              >
                Next
              </Link>
            </li>
          </ul>
        </div>
      </Row>
    </Fragment>
  );
};

export default TableContainer;
