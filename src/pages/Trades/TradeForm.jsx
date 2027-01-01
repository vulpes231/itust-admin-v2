import React, { useState } from "react";
import { Col, Row } from "reactstrap";
import { getAccessToken } from "../../helpers/api_helper";
import BuyForm from "./BuyForm";
import SellOrder from "./SellOrder";

const TradeForm = ({ onClose, action, orderData }) => {
  const tk = getAccessToken();

  const [order, setOrder] = useState(action === "close" ? "sell" : "buy");

  return (
    <React.Fragment>
      <Row className="mb-4">
        <Col>
          <button
            type="button"
            onClick={() => setOrder("buy")}
            className={`btn text-capitalize ${
              order === "buy" ? "btn-success" : "btn-light"
            } w-100`}
          >
            Buy
          </button>
        </Col>

        <Col>
          <button
            type="button"
            onClick={() => setOrder("sell")}
            className={`btn text-capitalize ${
              order === "sell" ? "btn-danger" : "btn-light"
            } w-100`}
          >
            Sell
          </button>
        </Col>
      </Row>

      {order === "buy" ? (
        <BuyForm token={tk} order={order} onClose={onClose} />
      ) : (
        <SellOrder
          token={tk}
          order={order}
          onClose={onClose}
          orderData={orderData}
        />
      )}
    </React.Fragment>
  );
};

export default TradeForm;
