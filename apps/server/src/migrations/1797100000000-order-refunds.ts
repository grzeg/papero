import {MigrationInterface, QueryRunner} from "typeorm";

export class OrderRefunds1797100000000 implements MigrationInterface {

   public async up(queryRunner: QueryRunner): Promise<any> {
        await queryRunner.query(`ALTER TABLE "order" ADD "customFieldsDeliveredat" TIMESTAMP`, undefined);
        await queryRunner.query(`CREATE TABLE "order_line_refund" ("createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "id" SERIAL NOT NULL, "quantity" integer NOT NULL, "amount" integer NOT NULL, "restocked" boolean NOT NULL, "orderLineId" integer NOT NULL, "orderId" integer NOT NULL, CONSTRAINT "PK_c6a0acd9e5775977650846b892c" PRIMARY KEY ("id"))`, undefined);
        await queryRunner.query(`CREATE INDEX "IDX_45308a4f5db545684aca930af4" ON "order_line_refund" ("orderLineId") `, undefined);
        await queryRunner.query(`CREATE INDEX "IDX_6ef4653a077bc02ceee14c8f38" ON "order_line_refund" ("orderId") `, undefined);
        await queryRunner.query(`ALTER TABLE "order_line_refund" ADD CONSTRAINT "FK_45308a4f5db545684aca930af41" FOREIGN KEY ("orderLineId") REFERENCES "order_line"("id") ON DELETE CASCADE ON UPDATE NO ACTION`, undefined);
        await queryRunner.query(`ALTER TABLE "order_line_refund" ADD CONSTRAINT "FK_6ef4653a077bc02ceee14c8f38e" FOREIGN KEY ("orderId") REFERENCES "order"("id") ON DELETE CASCADE ON UPDATE NO ACTION`, undefined);
   }

   public async down(queryRunner: QueryRunner): Promise<any> {
        await queryRunner.query(`ALTER TABLE "order_line_refund" DROP CONSTRAINT "FK_6ef4653a077bc02ceee14c8f38e"`, undefined);
        await queryRunner.query(`ALTER TABLE "order_line_refund" DROP CONSTRAINT "FK_45308a4f5db545684aca930af41"`, undefined);
        await queryRunner.query(`DROP INDEX "public"."IDX_6ef4653a077bc02ceee14c8f38"`, undefined);
        await queryRunner.query(`DROP INDEX "public"."IDX_45308a4f5db545684aca930af4"`, undefined);
        await queryRunner.query(`DROP TABLE "order_line_refund"`, undefined);
        await queryRunner.query(`ALTER TABLE "order" DROP COLUMN "customFieldsDeliveredat"`, undefined);
   }

}
