import numeral from "numeral";
import React from "react";

const Type = (cell) => {
  return (
    <React.Fragment>
      {cell.getValue() === "Buy" ? (
        <span className="type text-success">{cell.getValue()}</span>
      ) : (
        <span className="type text-danger">{cell.getValue()}</span>
      )}
    </React.Fragment>
  );
};

const Amount = (cell) => {
  return (
    <React.Fragment>
      {numeral(cell.getValue()).format("$0,0.00")}
    </React.Fragment>
  );
};

const Quantity = (cell) => {
  return <React.Fragment>{cell.getValue()?.toFixed(5)}</React.Fragment>;
};

const OrderValue = (cell) => {
  const currentValue = cell?.row?.original?.performance?.currentValue;
  const marginDebt = cell?.row?.original?.marginDebt;

  const total = currentValue - marginDebt;
  return <React.Fragment> {numeral(total).format("$0,0.00")}</React.Fragment>;
};

const Roi = ({ total, extra }) => {
  const parsedTotal = Number(total);
  const parsedExtra = Number(extra);

  const roi =
    (Number.isFinite(parsedTotal) ? parsedTotal : 0) -
    (Number.isFinite(parsedExtra) ? parsedExtra : 0);

  return (
    <span className={roi < 0 ? "text-danger" : "text-success"}>
      {numeral(roi).format("$0,0.00")}
    </span>
  );
};

const Overall = ({ total }) => {
  const parsedTotal = Number(total);

  const roi = Number.isFinite(parsedTotal) ? parsedTotal : 0;

  return (
    <span className={roi < 0 ? "text-danger" : "text-success"}>
      {numeral(roi).format("$0,0.00")}
    </span>
  );
};

const Price = (cell) => {
  return (
    <React.Fragment>
      <span className="text-capitalize">{cell.getValue()}</span>
    </React.Fragment>
  );
};

const Extra = (cell) => {
  const trade = cell.row.original;

  // console.log(trade);
  return (
    <React.Fragment>
      {numeral(cell.getValue()).format("$0,0.00")}
    </React.Fragment>
  );
};

const Leverage = (cell) => {
  return (
    <React.Fragment>
      {cell.getValue() ? `${cell.getValue()}X` : "-"}
    </React.Fragment>
  );
};

const Status = (cell) => {
  return (
    <React.Fragment>
      {cell.getValue() === "pending" ? (
        <span className="badge bg-warning-subtle text-warning text-uppercase">
          {cell.getValue()}
        </span>
      ) : cell.getValue() === "open" ? (
        <span className="badge bg-success-subtle text-success text-uppercase">
          {cell.getValue()}
        </span>
      ) : cell.getValue() === "closed" ? (
        <span className="badge bg-danger-subtle text-danger text-uppercase">
          {cell.getValue()}
        </span>
      ) : null}
    </React.Fragment>
  );
};

export {
  Type,
  Quantity,
  OrderValue,
  Roi,
  Price,
  Status,
  Amount,
  Extra,
  Leverage,
  Overall,
};
