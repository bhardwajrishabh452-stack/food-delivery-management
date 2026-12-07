import React from "react";
import { RiderList } from "./RiderList";

export const RiderApprovals = () => (
  <RiderList
    initialStatus="pending"
    pageTitle="Delivery Rider Approval Queue"
    pageSubtitle="Verify rider driving licenses, identity documents, and vehicle details before enabling dispatch."
  />
);
