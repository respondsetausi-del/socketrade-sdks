import { Socketrade } from "socketrade";

const sr = new Socketrade(process.env.SOCKETRADE_API_KEY ?? "");

const usage = await sr.usage();
console.log("seats", usage.seatsUsed, "of", usage.seats);

const accountId = process.env.SOCKETRADE_ACCOUNT_ID;
if (accountId) {
  const status = await sr.status(accountId);
  console.log("status", status.status, status.account?.balance);
}
