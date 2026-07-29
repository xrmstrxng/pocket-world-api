export interface AuthenticateUserOutput {
  accessToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
}
