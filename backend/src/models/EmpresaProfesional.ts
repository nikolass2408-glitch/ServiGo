import { Document, model, Schema, Types } from "mongoose";

export interface IEmpresaProfesional extends Document {
  empresa: Types.ObjectId;
  profesional: Types.ObjectId;
  estado: "PENDIENTE" | "ACTIVA" | "INACTIVA";
  cargo: string;
}

// Vínculo directo entre una empresa y un profesional cargado por el dueño.
// Ya no existen invitaciones por correo: el dueño registra al profesional y queda ACTIVO.
const empresaProfesionalSchema = new Schema<IEmpresaProfesional>(
  {
    empresa: { type: Schema.Types.ObjectId, ref: "Empresa", required: true },
    profesional: { type: Schema.Types.ObjectId, ref: "Profesional", required: true },
    estado: { type: String, enum: ["PENDIENTE", "ACTIVA", "INACTIVA"], default: "ACTIVA" },
    cargo: { type: String, default: "", trim: true },
  },
  { timestamps: true }
);

empresaProfesionalSchema.index({ empresa: 1, profesional: 1 }, { unique: true });

export const EmpresaProfesional = model<IEmpresaProfesional>(
  "EmpresaProfesional",
  empresaProfesionalSchema
);
