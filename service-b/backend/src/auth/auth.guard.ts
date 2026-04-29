import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from "@nestjs/common";
import { GqlExecutionContext } from "@nestjs/graphql";
import { CognitoJwtVerifier } from "aws-jwt-verify";
import { ConfigService } from "@nestjs/config";

@Injectable()
export class AuthGuard implements CanActivate {
  private verifier: any;
  private isDevelopment: boolean;

  constructor(private configService: ConfigService) {
    const userPoolId = this.configService.get<string>("aws.userPoolId");
    const region = this.configService.get<string>("aws.region");
    const environment = this.configService.get<string>("environment");

    this.isDevelopment =
      environment === "dev" &&
      (!userPoolId || userPoolId === "us-east-1_CHANGEME");

    if (!this.isDevelopment) {
      this.verifier = CognitoJwtVerifier.create({
        userPoolId,
        tokenUse: "access",
        clientId: null, // Accept any client ID
      });
    }
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // Skip auth in development mode without valid Cognito config
    if (this.isDevelopment) {
      const ctx = GqlExecutionContext.create(context);
      const request = ctx.getContext().req;

      // Set a mock user for development
      request.user = {
        userId: "dev-user-123",
        username: "devuser",
        email: "dev@example.com",
        groups: ["users"],
      };
      return true;
    }

    const ctx = GqlExecutionContext.create(context);
    const request = ctx.getContext().req;

    const token = this.extractTokenFromHeader(request);
    if (!token) {
      throw new UnauthorizedException("No authorization token found");
    }

    try {
      const payload = await this.verifier.verify(token);
      request.user = {
        userId: payload.sub,
        username: payload.username,
        email: payload.email,
        groups: payload["cognito:groups"] || [],
      };
      return true;
    } catch (error) {
      throw new UnauthorizedException("Invalid or expired token");
    }
  }

  private extractTokenFromHeader(request: any): string | undefined {
    const [type, token] = request.headers.authorization?.split(" ") ?? [];
    return type === "Bearer" ? token : undefined;
  }
}
