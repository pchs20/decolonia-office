import { getOpenApiDocument } from "@/api/openapi/openapi";

describe("OpenAPI document", () => {
  it("includes client and worker REST endpoints", () => {
    const doc = getOpenApiDocument();

    expect(doc.paths["/api/clients"]).toBeDefined();
    expect(doc.paths["/api/clients/{id}"]).toBeDefined();
    expect(doc.paths["/api/workers"]).toBeDefined();
    expect(doc.paths["/api/workers/{id}"]).toBeDefined();
  });

  it("documents supported methods and success status codes", () => {
    const doc = getOpenApiDocument();

    expect(doc.paths["/api/clients"].get.responses["200"]).toBeDefined();
    expect(doc.paths["/api/clients"].post.responses["201"]).toBeDefined();
    expect(doc.paths["/api/clients/{id}"].get.responses["200"]).toBeDefined();
    expect(doc.paths["/api/clients/{id}"].patch.responses["200"]).toBeDefined();
    expect(doc.paths["/api/clients/{id}"].delete.responses["204"]).toBeDefined();

    expect(doc.paths["/api/workers"].get.responses["200"]).toBeDefined();
    expect(doc.paths["/api/workers"].post.responses["201"]).toBeDefined();
    expect(doc.paths["/api/workers/{id}"].get.responses["200"]).toBeDefined();
    expect(doc.paths["/api/workers/{id}"].patch.responses["200"]).toBeDefined();
    expect(doc.paths["/api/workers/{id}"].delete.responses["204"]).toBeDefined();
  });

  it("documents required business dates on commercial documents", () => {
    const doc = getOpenApiDocument();
    expect((doc.components.schemas.Budget.properties.deliveredAt as { nullable?: boolean }).nullable).not.toBe(true);
    expect((doc.components.schemas.Invoice.properties.issuedAt as { nullable?: boolean }).nullable).not.toBe(true);
  });
});

describe("OpenAPI draft preview endpoints", () => {
  it("documents the budget and invoice preview PDF endpoints", () => {
    const doc = getOpenApiDocument();

    for (const operation of [doc.paths["/api/budgets/preview-pdf"].post, doc.paths["/api/invoices/preview-pdf"].post]) {
      expect(operation.requestBody.required).toBe(true);
      expect(operation.responses["200"].content["application/pdf"]).toBeDefined();
      expect(operation.responses["400"]).toBeDefined();
      expect(operation.responses["401"]).toBeDefined();
    }
  });
});
