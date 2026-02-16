
import { ServiceBroker } from "moleculer";
import ProductsService from "../../../services/products.service";

jest.mock("../../../utils", () => ({
    AppError: class extends Error {
        code: number;
        type: string;
        data: any;
        constructor(message: string, code: number, type: string, data?: any) {
            super(message);
            this.code = code;
            this.type = type;
            this.data = data;
        }
    }
}));

jest.mock("../../../models", () => ({
    Product: { sequelize: {} }
}));

describe("ProductsService", () => {
    let broker: ServiceBroker;
    let service: ProductsService;
    let mockAdapter: any;

    beforeAll(() => {
        broker = new ServiceBroker({ logger: false });
        service = broker.createService(ProductsService) as ProductsService;

        mockAdapter = {
            connect: jest.fn().mockResolvedValue(undefined),
            disconnect: jest.fn().mockResolvedValue(undefined),
            insert: jest.fn(),
            entityToObject: jest.fn(o => o),
            afterRetrieveTransformID: jest.fn(o => o),
            find: jest.fn(),
            findById: jest.fn(),
            removeById: jest.fn(),
            update: jest.fn()
        };
        service.adapter = mockAdapter;

        return broker.start();
    });

    afterAll(() => broker.stop());
    afterEach(() => jest.clearAllMocks());

    const userMeta = { user: { id: 1, email: "user@example.com" } };

    describe("create", () => {
        it("should create a product", async () => {
            mockAdapter.insert.mockResolvedValue({ id: 1, name: "Product 1", price: 100, userId: 1 });

            const res = await broker.call("products.create", {
                name: "Product 1",
                price: 100,
                stock: 10
            }, { meta: userMeta });

            expect(mockAdapter.insert).toHaveBeenCalledWith(expect.objectContaining({
                name: "Product 1",
                price: 100,
                userId: 1
            }));
            expect(res).toEqual(expect.objectContaining({ id: 1 }));
        });

        it("should validate input", async () => {
            await expect(broker.call("products.create", {
                name: "P",
            }, { meta: userMeta })).rejects.toThrow();
        });
    });

    describe("list", () => {
        it("should list user products", async () => {
            mockAdapter.find.mockResolvedValue([]);
            await broker.call("products.list", {}, { meta: userMeta });
            expect(mockAdapter.find).toHaveBeenCalledWith(expect.objectContaining({
                query: { userId: 1 }
            }));
        });
    });

    describe("get", () => {
        it("should get a product if owned", async () => {
            mockAdapter.findById.mockResolvedValue({ id: 1, userId: 1, name: "P1" });
            const res = await broker.call("products.get", { id: 1 }, { meta: userMeta });
            expect(res).toEqual(expect.objectContaining({ id: 1 }));
        });

        it("should throw if not found", async () => {
            mockAdapter.findById.mockResolvedValue(null);
            await expect(broker.call("products.get", { id: 1 }, { meta: userMeta })).rejects.toThrow("Product not found");
        });

        it("should throw if not owned", async () => {
            mockAdapter.findById.mockResolvedValue({ id: 1, userId: 2, name: "P1" }); // Different user
            await expect(broker.call("products.get", { id: 1 }, { meta: userMeta })).rejects.toThrow("You do not own this product");
        });
    });
});
