import { registerContainer } from "../dyapi/dyapi.js";
import { MySQLContainer } from "../dyapi/MysqlContainer.dyapi.js";
import process from "process";
import { config } from "dotenv";
config();

export const ptpContainer = new MySQLContainer({
    host: process.env.db_ip, port: parseInt(process.env.db_port),
    user: process.env.db_user,
    password: process.env.db_pw,
    database:  process.env.db_db
}, true);

export default async () => {
    await registerContainer("ptp", ptpContainer);
}


