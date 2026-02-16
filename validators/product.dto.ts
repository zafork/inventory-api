import { IsString, IsNumber, Min, MinLength, IsOptional, IsInt } from "class-validator";

export class CreateProductDto {
    @IsString()
    @MinLength(3)
    name!: string;

    @IsNumber()
    @Min(0)
    price!: number;

    @IsInt()
    @Min(0)
    stock!: number;
}

export class UpdateProductDto {
    @IsOptional()
    @IsString()
    @MinLength(3)
    name?: string;

    @IsOptional()
    @IsNumber()
    @Min(0)
    price?: number;

    @IsOptional()
    @IsInt()
    @Min(0)
    stock?: number;
}
