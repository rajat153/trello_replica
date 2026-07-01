import { Schema, model, Document } from 'mongoose';

export interface ICard extends Document {
  name: string;
  description: string;
  list: Schema.Types.ObjectId;
  board: Schema.Types.ObjectId;
  assignedUser: Schema.Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const CardSchema = new Schema<ICard>(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    list: { type: Schema.Types.ObjectId, ref: 'BoardList', required: true },
    board: { type: Schema.Types.ObjectId, ref: 'Board', required: true },
    assignedUser: { type: Schema.Types.ObjectId, ref: 'User', default: null }
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (doc, ret) => {
        const json = ret as any;
        json.id = json._id.toString();
        delete json._id;
        delete json.__v;
        return json;
      }
    }
  }
);

export const Card = model<ICard>('Card', CardSchema);
