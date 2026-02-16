
import { ServiceBroker, Context } from "moleculer";
import AuthService from "../../../services/auth.service";
import { AuthUtils } from "../../../utils";

jest.mock("../../../utils", () => {
    return {
        AppError: jest.requireActual("../../../utils/AppError").AppError,
        AuthUtils: {
            hashPassword: jest.fn(),
            comparePassword: jest.fn(),
            generateAccessToken: jest.fn(),
            generateRefreshToken: jest.fn(),
            verifyToken: jest.fn(),
            generateRandomToken: jest.fn(),
        }
    };
});

jest.mock("../../../models", () => ({
    User: { sequelize: {} },
    RefreshToken: {
        create: jest.fn(),
        findOne: jest.fn(),
        update: jest.fn(),
    }
}));

describe("AuthService", () => {
    let broker: ServiceBroker;
    let service: AuthService;
    let mockAdapter: any;

    beforeAll(() => {
        broker = new ServiceBroker({ logger: false });
        service = broker.createService(AuthService) as AuthService;

        mockAdapter = {
            connect: jest.fn().mockResolvedValue(undefined),
            disconnect: jest.fn().mockResolvedValue(undefined),
            entityToObject: jest.fn(o => o),
            afterRetrieveTransformID: jest.fn(o => o),
            count: jest.fn(),
            insert: jest.fn(),
            findOne: jest.fn(),
            findById: jest.fn(),
            removeById: jest.fn(),
            update: jest.fn(),
            db: {
                transaction: jest.fn(async (cb) => await cb({
                    LOCK: { UPDATE: "UPDATE" }
                }))
            }
        };
        service.adapter = mockAdapter;

        return broker.start();
    });

    afterAll(() => broker.stop());

    afterEach(() => {
        jest.clearAllMocks();
    });

    describe("register", () => {
        it("should register a user", async () => {
            mockAdapter.count.mockResolvedValue(0);
            mockAdapter.insert.mockResolvedValue({ id: 1, email: "test@example.com" });
            (AuthUtils.hashPassword as jest.Mock).mockResolvedValue("hashed_password");

            const res = await broker.call("auth.register", {
                email: "test@example.com",
                password: "password",
                name: "Test User"
            });

            expect(mockAdapter.count).toHaveBeenCalled();
            expect(AuthUtils.hashPassword).toHaveBeenCalledWith("password");
            expect(mockAdapter.insert).toHaveBeenCalled();
            expect(res).toEqual({
                success: true,
                message: "User registered successfully. Please login."
            });
        });

        it("should throw error if email exists", async () => {
            mockAdapter.count.mockResolvedValue(1);

            await expect(broker.call("auth.register", {
                email: "existing@example.com",
                password: "password",
                name: "Test User"
            })).rejects.toThrow("Email already exists");
        });
    });

    describe("login", () => {
        it("should login successfully", async () => {
            const user = { id: 1, email: "test@example.com", password: "hashed_password", name: "Test User" };
            mockAdapter.findOne.mockResolvedValue(user);
            (AuthUtils.comparePassword as jest.Mock).mockResolvedValue(true);
            (AuthUtils.generateAccessToken as jest.Mock).mockReturnValue("access_token");
            (AuthUtils.generateRefreshToken as jest.Mock).mockReturnValue({ token: "refresh_token", jti: "jti" });
        });
    });
});
