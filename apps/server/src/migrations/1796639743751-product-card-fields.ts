import {MigrationInterface, QueryRunner} from "typeorm";

export class ProductCardFields1796639743751 implements MigrationInterface {

   public async up(queryRunner: QueryRunner): Promise<any> {
        await queryRunner.query(`ALTER TABLE "product" ADD "customFieldsWidthcm" integer`, undefined);
        await queryRunner.query(`ALTER TABLE "product" ADD "customFieldsDepthcm" integer`, undefined);
        await queryRunner.query(`ALTER TABLE "product" ADD "customFieldsHeightcm" integer`, undefined);
        await queryRunner.query(`ALTER TABLE "product" ADD "customFieldsLoadcapacitykg" integer`, undefined);
        await queryRunner.query(`ALTER TABLE "product" ADD "customFieldsAvailability" character varying(255)`, undefined);
        await queryRunner.query(`ALTER TABLE "product" ADD "customFieldsLeadtimedays" integer`, undefined);
        await queryRunner.query(`ALTER TABLE "product" ADD "customFieldsRequiresassembly" boolean NOT NULL DEFAULT false`, undefined);
        await queryRunner.query(`ALTER TABLE "product" ADD "customFieldsShippingclass" character varying(255)`, undefined);
   }

   public async down(queryRunner: QueryRunner): Promise<any> {
        await queryRunner.query(`ALTER TABLE "product" DROP COLUMN "customFieldsShippingclass"`, undefined);
        await queryRunner.query(`ALTER TABLE "product" DROP COLUMN "customFieldsRequiresassembly"`, undefined);
        await queryRunner.query(`ALTER TABLE "product" DROP COLUMN "customFieldsLeadtimedays"`, undefined);
        await queryRunner.query(`ALTER TABLE "product" DROP COLUMN "customFieldsAvailability"`, undefined);
        await queryRunner.query(`ALTER TABLE "product" DROP COLUMN "customFieldsLoadcapacitykg"`, undefined);
        await queryRunner.query(`ALTER TABLE "product" DROP COLUMN "customFieldsHeightcm"`, undefined);
        await queryRunner.query(`ALTER TABLE "product" DROP COLUMN "customFieldsDepthcm"`, undefined);
        await queryRunner.query(`ALTER TABLE "product" DROP COLUMN "customFieldsWidthcm"`, undefined);
   }

}
