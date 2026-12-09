import {MigrationInterface, QueryRunner} from "typeorm";

export class OrderLifecycle1796800000000 implements MigrationInterface {

   public async up(queryRunner: QueryRunner): Promise<any> {
        await queryRunner.query(`ALTER TABLE "order" ADD "customFieldsAwaitingpaymentsince" TIMESTAMP`, undefined);
   }

   public async down(queryRunner: QueryRunner): Promise<any> {
        await queryRunner.query(`ALTER TABLE "order" DROP COLUMN "customFieldsAwaitingpaymentsince"`, undefined);
   }

}
