import React from "react";
import { RestaurantList } from "./RestaurantList";

export const RestaurantApprovals = () => (
  <RestaurantList
    initialStatus="pending"
    pageTitle="Restaurant Approval Queue"
    pageSubtitle="Verify submitted restaurant details and business documents before approving them onto FDS."
  />
);
