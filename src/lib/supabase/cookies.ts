// The browser client has to read the session, so these cookies cannot be HttpOnly. In production they
// are at least never sent over plain HTTP.
export const cookieOptions = { secure: process.env.NODE_ENV === "production" };
