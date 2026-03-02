import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type PromocodeDocument = HydratedDocument<Promocode>;

@Schema({ timestamps: true })
export class Promocode {
  @Prop({ type: String, required: true, unique: true, uppercase: true })
  code: string;

  @Prop({ type: Number, required: true, min: 1, max: 100 })
  discountPercent: number;

  @Prop({ type: Number, default: null })
  usageLimit: number | null;

  @Prop({ type: Number, default: null })
  perUserLimit: number | null;

  @Prop({ type: Date, default: null })
  dateFrom: Date | null;

  @Prop({ type: Date, default: null })
  dateTo: Date | null;

  @Prop({ type: Boolean, default: true })
  isActive: boolean;

  createdAt: Date;
  updatedAt: Date;
}

export const PromocodeSchema = SchemaFactory.createForClass(Promocode);
