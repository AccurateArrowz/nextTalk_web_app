import { sendSuccess, sendError } from "../../src/utils/response.js";

function createMockResponse() {
  const response: any = {};

  response.status = jest.fn().mockReturnValue(response);
  response.json = jest.fn().mockReturnValue(response);

  return response;
}

describe("response helpers", () => {
  it("formats success responses with an optional message", () => {
    const res = createMockResponse();

    sendSuccess(res, { id: "user_1" }, "Created", 201);

    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith({
      success: true,
      data: { id: "user_1" },
      message: "Created"
    });
  });

  it("formats error responses", () => {
    const res = createMockResponse();

    sendError(res, "Bad request", 400);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: "Bad request"
    });
  });
});
