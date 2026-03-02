import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type OrderDocument = HydratedDocument<Order>;

@Schema({ timestamps: true })
export class Order {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  userId: Types.ObjectId;

  @Prop({ type: Number,required: true, min: 0 })
  amount: number;

  @Prop({ type: Number, default: 0 })
  discountAmount: number;

  @Prop({ type: Types.ObjectId, ref: 'Promocode', default: null })
  promocodeId: Types.ObjectId | null;

  createdAt: Date;
  updatedAt: Date;
}

export const OrderSchema = SchemaFactory.createForClass(Order);
