import { Errors } from "moleculer";

export class AppError extends Errors.MoleculerError {
    constructor(message: string, code: number, type: string, data?: any) {
        super(message, code, type, data);
    }
}
