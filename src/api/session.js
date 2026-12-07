// Session string from the launch URL: https://host/S0006/?<launch params>
// Everything after "?" is sent as-is in the `data` field of every request
// (same contract as Mayan Empire). Without it the game cannot talk to the
// server, so spinning stays disabled.
export const SESSION = window.location.href.split("?")[1] ?? "";

export const hasSession = () => SESSION.length > 0;
