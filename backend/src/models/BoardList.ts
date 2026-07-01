import { Schema, model, Document } from 'mongoose';

export interface IBoardList extends Document {
  name: string;
  board: Schema.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const BoardListSchema = new Schema<IBoardList>(
  {
    name: { type: String, required: true, trim: true },
    board: { type: Schema.Types.ObjectId, ref: 'Board', required: true }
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

export const BoardList = model<IBoardList>('BoardList', BoardListSchema);
