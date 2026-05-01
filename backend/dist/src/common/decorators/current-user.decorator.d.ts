export interface AuthUser {
    id: string;
    email: string;
    fullName: string;
    orgUnitId: string | null;
}
export declare const CurrentUser: (...dataOrPipes: unknown[]) => ParameterDecorator;
