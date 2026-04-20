require("dotenv").config({ override: true });
const express = require("express");
const cors = require("cors");
const { CognitoJwtVerifier } = require("aws-jwt-verify");
const {
  CognitoIdentityProviderClient,
  AdminCreateUserCommand,
  AdminSetUserPasswordCommand,
  ForgotPasswordCommand,
  ConfirmForgotPasswordCommand,
  ChangePasswordCommand,
  InitiateAuthCommand,
  RespondToAuthChallengeCommand,
} = require("@aws-sdk/client-cognito-identity-provider");

const app = express();
const PORT = 4000;

const AWS_REGION = "us-east-2";
const USER_POOL_ID = "us-east-2_OZ9mPRNy6";
const APP_CLIENT_ID = "44hiee2ale8telijid9u5macan";

app.use(cors());
app.use(express.json());

console.log("Using key:", process.env.AWS_ACCESS_KEY_ID);

const cognitoClient = new CognitoIdentityProviderClient({
  region: AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

// Mock internal users table
const internalUsers = [
  {
    id: 1,
    cognito_sub: "41cb4560-c0f1-7093-5b29-4133879491af",
    email: "staff@test.com",
    user_type: "staff",
    status: "active",
    schools: ["School A", "School B"],
    role: "admin",
  },
  {
    id: 2,
    cognito_sub: "parent-sub-placeholder", // replace with real parent sub
    email: "parent@test.com",
    user_type: "parent",
    status: "active",
    students: ["Student One", "Student Two"],
  },
  {
    id: 3,
    cognito_sub: "student-sub-placeholder", // replace with real student sub
    email: "student@test.com",
    user_type: "student",
    status: "active",
    self_student_id: 101,
  },
  {
    id: 4,
    cognito_sub: "012b7540-20f1-704a-3c6b-7aba9120f0e8",
    email: "Ezequiel@test.com",
    user_type: "student",
    status: "active",
    self_student_id: 101,
  },
];

const verifier = CognitoJwtVerifier.create({
  userPoolId: USER_POOL_ID,
  tokenUse: "access",
  clientId: APP_CLIENT_ID,
});

app.get("/health", (req, res) => {
  res.json({ ok: true });
});

// Create a Cognito user from an admin/backend flow
app.post("/sandbox/admin-create-user", async (req, res) => {
  try {
    const { email, firstName, lastName } = req.body;

    if (!email || !firstName || !lastName) {
      return res.status(400).json({
        error: "email, firstName and lastName are required",
      });
    }

    const command = new AdminCreateUserCommand({
      UserPoolId: USER_POOL_ID,
      Username: email,
      MessageAction: "SUPPRESS",
      DesiredDeliveryMediums: ["EMAIL"],
      UserAttributes: [
        { Name: "email", Value: email },
        { Name: "email_verified", Value: "true" },
        { Name: "name", Value: firstName },
        { Name: "family_name", Value: lastName },
      ],
    });

    const response = await cognitoClient.send(command);

    return res.status(201).json({
      message: "User created successfully in Cognito",
      cognito_user: response.User || null,
    });
  } catch (error) {
    console.error("AdminCreateUser error:", error);

    return res.status(500).json({
      error: "Failed to create user in Cognito",
      details: error.message,
    });
  }
});


app.post("/sandbox/admin-set-password", async (req, res) => {
  try {
    const { email, password, permanent = false } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        error: "email and password are required",
      });
    }

    const command = new AdminSetUserPasswordCommand({
      UserPoolId: USER_POOL_ID,
      Username: email,
      Password: password,
      Permanent: permanent,
    });

    await cognitoClient.send(command);

    return res.status(200).json({
      message: "Password set successfully in Cognito",
      username: email,
      permanent,
    });
  } catch (error) {
    console.error("AdminSetUserPassword error:", error);

    return res.status(500).json({
      error: "Failed to set password in Cognito",
      details: error.message,
    });
  }
});

app.post("/sandbox/forgot-password", async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        error: "email is required",
      });
    }

    const command = new ForgotPasswordCommand({
      ClientId: APP_CLIENT_ID,
      Username: email,
    });

    const response = await cognitoClient.send(command);

    return res.status(200).json({
      message: "Forgot password flow started successfully",
      code_delivery_details: response.CodeDeliveryDetails || null,
    });
  } catch (error) {
    console.error("ForgotPassword error:", error);

    return res.status(500).json({
      error: "Failed to start forgot password flow",
      details: error.message,
    });
  }
});

app.post("/sandbox/confirm-forgot-password", async (req, res) => {
  try {
    const { email, confirmationCode, newPassword } = req.body;

    if (!email || !confirmationCode || !newPassword) {
      return res.status(400).json({
        error: "email, confirmationCode and newPassword are required",
      });
    }

    const command = new ConfirmForgotPasswordCommand({
      ClientId: APP_CLIENT_ID,
      Username: email,
      ConfirmationCode: confirmationCode,
      Password: newPassword,
    });

    await cognitoClient.send(command);

    return res.status(200).json({
      message: "Forgot password flow confirmed successfully",
      username: email,
    });
  } catch (error) {
    console.error("ConfirmForgotPassword error:", error);

    return res.status(500).json({
      error: "Failed to confirm forgot password flow",
      details: error.message,
    });
  }
});

app.post("/sandbox/change-password", async (req, res) => {
  try {
    const { accessToken, previousPassword, proposedPassword } = req.body;

    if (!accessToken || !previousPassword || !proposedPassword) {
      return res.status(400).json({
        error: "accessToken, previousPassword and proposedPassword are required",
      });
    }

    const command = new ChangePasswordCommand({
      AccessToken: accessToken,
      PreviousPassword: previousPassword,
      ProposedPassword: proposedPassword,
    });

    await cognitoClient.send(command);

    return res.status(200).json({
      message: "Password changed successfully",
    });
  } catch (error) {
    console.error("ChangePassword error:", error);

    return res.status(500).json({
      error: "Failed to change password",
      details: error.message,
    });
  }
});

app.post("/sandbox/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        error: "email and password are required",
      });
    }

    const command = new InitiateAuthCommand({
      AuthFlow: "USER_PASSWORD_AUTH",
      ClientId: APP_CLIENT_ID,
      AuthParameters: {
        USERNAME: email,
        PASSWORD: password,
      },
    });

    const response = await cognitoClient.send(command);

    // Case 1: Cognito completed authentication and returned tokens
    if (response.AuthenticationResult) {
      return res.status(200).json({
        message: "Login successful",
        challengeRequired: false,
        tokens: {
          accessToken: response.AuthenticationResult.AccessToken,
          idToken: response.AuthenticationResult.IdToken,
          refreshToken: response.AuthenticationResult.RefreshToken,
          expiresIn: response.AuthenticationResult.ExpiresIn,
          tokenType: response.AuthenticationResult.TokenType,
        },
      });
    }

    // Case 2: Cognito requires an extra step, such as NEW_PASSWORD_REQUIRED
    return res.status(200).json({
      message: "Additional challenge required",
      challengeRequired: true,
      challengeName: response.ChallengeName,
      session: response.Session || null,
      challengeParameters: response.ChallengeParameters || {},
    });
  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      error: "Login failed",
      details: error.message,
    });
  }
});

app.post("/sandbox/respond-new-password-required", async (req, res) => {
  try {
    const { email, newPassword, session } = req.body;

    if (!email || !newPassword || !session) {
      return res.status(400).json({
        error: "email, newPassword and session are required",
      });
    }

    const command = new RespondToAuthChallengeCommand({
      ClientId: APP_CLIENT_ID,
      ChallengeName: "NEW_PASSWORD_REQUIRED",
      Session: session,
      ChallengeResponses: {
        USERNAME: email,
        NEW_PASSWORD: newPassword,
      },
    });

    const response = await cognitoClient.send(command);

    if (response.AuthenticationResult) {
      return res.status(200).json({
        message: "New password challenge completed successfully",
        challengeRequired: false,
        tokens: {
          accessToken: response.AuthenticationResult.AccessToken,
          idToken: response.AuthenticationResult.IdToken,
          refreshToken: response.AuthenticationResult.RefreshToken,
          expiresIn: response.AuthenticationResult.ExpiresIn,
          tokenType: response.AuthenticationResult.TokenType,
        },
      });
    }

    return res.status(200).json({
      message: "Challenge response submitted, but another challenge is still required",
      challengeRequired: true,
      challengeName: response.ChallengeName || null,
      session: response.Session || null,
      challengeParameters: response.ChallengeParameters || {},
    });
  } catch (error) {
    console.error("RespondToAuthChallenge error:", error);

    return res.status(500).json({
      error: "Failed to complete NEW_PASSWORD_REQUIRED challenge",
      details: error.message,
    });
  }
});

app.get("/me", async (req, res) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        error: "Missing or invalid Authorization header",
      });
    }

    const token = authHeader.split(" ")[1];
    const payload = await verifier.verify(token);

    // Primary match by Cognito sub
    let internalUser = internalUsers.find(
      (user) => user.cognito_sub === payload.sub
    );

    // Optional fallback by email if available in payload
    if (!internalUser && payload.email) {
      internalUser = internalUsers.find(
        (user) => user.email === payload.email
      );
    }

    if (!internalUser) {
      return res.status(404).json({
        error: "Authenticated in Cognito, but no internal user mapping was found",
        cognito_sub: payload.sub,
        cognito_email: payload.email || null,
        token_payload: payload,
      });
    }

    return res.json({
      message: "JWT validated successfully",
      cognito: {
        sub: payload.sub,
        client_id: payload.client_id,
        username: payload.username,
        token_use: payload.token_use,
        scope: payload.scope,
        email: payload.email || null,
      },
      internal_user: internalUser,
    });
  } catch (error) {
    console.error("JWT validation error:", error);

    return res.status(401).json({
      error: "Invalid or expired token",
      details: error.message,
    });
  }
});

app.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`);
});