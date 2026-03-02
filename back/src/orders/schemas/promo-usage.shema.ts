import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type PromoUsageDocument = HydratedDocument<PromoUsage>;

@Schema({ timestamps: true })
export class PromoUsage {
  @Prop({ type: Types.ObjectId, ref: 'Promocode', required: true })
  promocodeId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  userId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Order', required: true })
  orderId: Types.ObjectId;

  @Prop({ type: Number, required: true })
  discountAmount: number;

  createdAt: Date;
  updatedAt: Date;
}

export const PromoUsageSchema = SchemaFactory.createForClass(PromoUsage);
