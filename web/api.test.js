import test from "node:test";
import assert from "node:assert/strict";
import { instant } from "./api.js";
test("campus times stay in India time", () =>
  assert.equal(
    instant({ eventDate: "2027-01-01T05:30:00" }),
    Date.UTC(2027, 0, 1),
  ));
