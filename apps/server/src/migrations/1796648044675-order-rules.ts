import {MigrationInterface, QueryRunner} from "typeorm";

export class OrderRules1796648044675 implements MigrationInterface {

   public async up(queryRunner: QueryRunner): Promise<any> {
        await queryRunner.query(`ALTER TABLE "order" ADD "customFieldsWantsinvoice" boolean NOT NULL DEFAULT false`, undefined);
        await queryRunner.query(`ALTER TABLE "order" ADD "customFieldsInvoicenip" character varying(255)`, undefined);
        await queryRunner.query(`ALTER TABLE "order" ADD "customFieldsInvoicecompanyname" character varying(255)`, undefined);
        await queryRunner.query(`ALTER TABLE "order" ADD "customFieldsReferralsource" character varying(255)`, undefined);
        await queryRunner.query(`ALTER TABLE "channel" ADD "customFieldsDeliveryquantitylimit" integer NOT NULL DEFAULT '3'`, undefined);
        await queryRunner.query(`ALTER TABLE "channel" ADD "customFieldsOrderquantitylimit" integer NOT NULL DEFAULT '10'`, undefined);
   }

   public async down(queryRunner: QueryRunner): Promise<any> {
        await queryRunner.query(`ALTER TABLE "channel" DROP COLUMN "customFieldsOrderquantitylimit"`, undefined);
        await queryRunner.query(`ALTER TABLE "channel" DROP COLUMN "customFieldsDeliveryquantitylimit"`, undefined);
        await queryRunner.query(`ALTER TABLE "order" DROP COLUMN "customFieldsReferralsource"`, undefined);
        await queryRunner.query(`ALTER TABLE "order" DROP COLUMN "customFieldsInvoicecompanyname"`, undefined);
        await queryRunner.query(`ALTER TABLE "order" DROP COLUMN "customFieldsInvoicenip"`, undefined);
        await queryRunner.query(`ALTER TABLE "order" DROP COLUMN "customFieldsWantsinvoice"`, undefined);
   }

}
