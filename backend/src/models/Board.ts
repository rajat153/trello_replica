import { Schema, model, Document } from 'mongoose';

export interface IBoard extends Document {
  name: string;
  privacy: 'PUBLIC' | 'PRIVATE';
  url: string;
  users: Schema.Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const BoardSchema = new Schema<IBoard>(
  {
    name: { type: String, required: true, trim: true },
    privacy: {
      type: String,
      enum: ['PUBLIC', 'PRIVATE'],
      default: 'PUBLIC'
    },
    url: { type: String },
    users: [{ type: Schema.Types.ObjectId, ref: 'User' }]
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

// Pre-save middleware to auto-populate the URL based on the MongoDB ID
BoardSchema.pre('save', function (next) {
  if (!this.url) {
    this.url = `/boards/${this._id.toString()}`;
  }
  next();
});

export const Board = model<IBoard>('Board', BoardSchema);
