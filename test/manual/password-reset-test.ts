
require("dotenv").config();
const { ServiceBroker } = require("moleculer");
const AuthService = require("../../services/auth.service").default;
const { User } = require("../../models");

async function runTest() {
    const broker = new ServiceBroker({
        logger: console,
        logLevel: "info"
    });

    broker.createService(AuthService);

    await broker.start();

    // Sync database
    await User.sync({ alter: true });

    try {
        const email = "reset.test@example.com";
        const password = "password123";

        // Cleanup previous test data
        await User.destroy({ where: { email } });

        console.log("--- 1. Register User ---");
        await broker.call("auth.register", {
            email,
            password,
            name: "Reset Test User"
        });
        console.log("User registered.");

        console.log("--- 2. Request Password Reset ---");
        await broker.call("auth.forgotPassword", { email });
        console.log("Forgot password requested.");

        // Retrieve token directly from DB
        const user = await User.findOne({ where: { email } });
        const token = user.resetPasswordToken;
        console.log("Retrieved token from DB:", token);

        if (!token) {
            throw new Error("Token not found in DB!");
        }

        console.log("--- 3. Reset Password ---");
        const newPassword = "newpassword456";
        await broker.call("auth.resetPassword", {
            token,
            newPassword
        });
        console.log("Password reset successful.");

        console.log("--- 4. Login with Old Password (should fail) ---");
        try {
            await broker.call("auth.login", {
                email,
                password
            });
            console.error("ERROR: Login with old password should have failed!");
        } catch (err) {
            console.log("Login with old password failed as expected:", err.message);
        }

        console.log("--- 5. Login with New Password (should succeed) ---");
        const loginResponse = await broker.call("auth.login", {
            email,
            password: newPassword
        });
        console.log("Login with new password successful. Access Token:", loginResponse.accessToken ? "Present" : "Missing");

    } catch (err) {
        console.error("Test failed:", err);
    } finally {
        await broker.stop();
        // process.exit(0); // Moleculer might hang
    }
}

runTest();
