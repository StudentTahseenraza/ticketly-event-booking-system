import { IUser, User, UserDocument } from '../models/User';

export class UserRepository {
  findByEmail(email: string): Promise<UserDocument | null> {
    return User.findOne({ email: email.toLowerCase() });
  }

  findById(id: string): Promise<UserDocument | null> {
    return User.findById(id);
  }

  create(data: IUser): Promise<UserDocument> {
    return User.create(data);
  }
}
